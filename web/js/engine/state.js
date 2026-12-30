// KOHPITIAM — Central Game State, Big Ambitions Interior/HR/Commodity Market & BA Formulas

import {
  ANALYTICS_BALANCE,
  BANK_LOAN_BALANCE,
  BOND_PERKS_BALANCE,
  BRANCH_BALANCE,
  CLOSING_BALANCE,
  COMPETITOR_BALANCE,
  ENDLESS_RENT_BALANCE,
  ENDLESS_SCORE_BALANCE,
  MARKET_BALANCE,
  PREP_BALANCE,
  ROLE_SPECIALIZATIONS,
  SATISFACTION_BALANCE,
  STOCK_FORECAST_BALANCE,
  TEAM_STATS_BALANCE,
  getCashGaugeTarget
} from '../config/balanceConfig.js';
import {
  STARTING_KAS,
  SANDBOX_STARTING_KAS,
  STARTING_PERCAYA,
  STARTING_DATA,
  DAILY_BASE_OPEX,
  FLOOR_GRID_COLS,
  FLOOR_GRID_ROWS,
  INGREDIENTS,
  MENUS,
  DAYS_CONFIG,
  FURNITURE_CATALOG,
  EMPLOYEE_ROSTER_POOL,
  MARKET_NEWS_POOL,
  WEATHER_TYPES,
  BRANCH_CATALOG,
  PERSONAS,
  SUPPLIER_TIERS,
  BUSINESS_POLICIES
} from '../data/gameData.js';

const SAVE_KEY = 'kohpitiam_save_v2';
const ENDLESS_LB_KEY = 'kohpitiam_endless_scores_v1';
const DASH_TUTORIAL_KEY = 'kohpitiam_dash_tutorial_done_v1';
const TUTORIAL_PROGRESS_KEY = 'kohpitiam_tutorial_progress_v1';
const TUTORIAL_AUTO_DISABLED_KEY = 'kohpitiam_tutorial_auto_disabled_v1';
export const SAVE_SCHEMA_VERSION = 8;

export const DEFAULT_TUTORIAL_PROGRESS = {
  prep_task: false,
  prep_market: false,
  prep_pricing: false,
  prep_strategy: false,
  prep_interior: false,
  prep_hr: false,
  prep_empire: false,
  ops_phase: false,
  dashboard: false
};

function readStoredTutorialProgress() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(TUTORIAL_PROGRESS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function setTutorialDone(state, tourKey, done = true) {
  if (!tourKey) return;
  const val = Boolean(done);
  if (state) {
    if (!state.tutorialProgress || typeof state.tutorialProgress !== 'object') {
      state.tutorialProgress = { ...DEFAULT_TUTORIAL_PROGRESS };
    }
    state.tutorialProgress[tourKey] = val;
    if (tourKey === 'dashboard') {
      state.dashboardTutorialDone = val;
    }
  }
  try {
    if (typeof localStorage !== 'undefined') {
      const stored = readStoredTutorialProgress();
      stored[tourKey] = val;
      localStorage.setItem(TUTORIAL_PROGRESS_KEY, JSON.stringify(stored));
      if (tourKey === 'dashboard') {
        if (val) localStorage.setItem(DASH_TUTORIAL_KEY, '1');
        else localStorage.removeItem(DASH_TUTORIAL_KEY);
      }
    }
  } catch {
    // ignore storage errors
  }
  if (state) saveGame(state);
}

export function isTutorialDone(state, tourKey) {
  if (!tourKey) return false;
  if (state?.tutorialProgress && typeof state.tutorialProgress[tourKey] === 'boolean') {
    return state.tutorialProgress[tourKey];
  }
  if (tourKey === 'dashboard' && state && typeof state.dashboardTutorialDone === 'boolean') {
    return state.dashboardTutorialDone;
  }
  const stored = readStoredTutorialProgress();
  if (typeof stored[tourKey] === 'boolean') {
    return stored[tourKey];
  }
  if (tourKey === 'dashboard') {
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(DASH_TUTORIAL_KEY) === '1';
      }
    } catch {
      // ignore storage errors
    }
  }
  return false;
}

export function setDashboardTutorialDone(state, done = true) {
  setTutorialDone(state, 'dashboard', done);
}

export function isDashboardTutorialDone(state) {
  return isTutorialDone(state, 'dashboard');
}

export function isTutorialAutoDisabled(state) {
  if (state && typeof state.tutorialAutoDisabled === 'boolean') {
    return state.tutorialAutoDisabled;
  }
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(TUTORIAL_AUTO_DISABLED_KEY) === '1';
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

export function setTutorialAutoDisabled(state, disabled = true) {
  const val = Boolean(disabled);
  if (state) {
    state.tutorialAutoDisabled = val;
  }
  try {
    if (typeof localStorage !== 'undefined') {
      if (val) localStorage.setItem(TUTORIAL_AUTO_DISABLED_KEY, '1');
      else localStorage.removeItem(TUTORIAL_AUTO_DISABLED_KEY);
    }
  } catch {
    // ignore storage errors
  }
  if (state) saveGame(state);
}

export function resetAllTutorials(state = null) {
  if (state) {
    state.tutorialProgress = { ...DEFAULT_TUTORIAL_PROGRESS };
    state.dashboardTutorialDone = false;
    state.tutorialAutoDisabled = false;
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TUTORIAL_PROGRESS_KEY);
      localStorage.removeItem(DASH_TUTORIAL_KEY);
      localStorage.removeItem(TUTORIAL_AUTO_DISABLED_KEY);
    }
  } catch {
    // ignore storage errors
  }
  if (state) saveGame(state);
}

export function getEndlessWeeklyRent(day) {
  const { daysPerWeek, baseWeeklyRent, weeklyGrowthMultiplier, roundStep } = ENDLESS_RENT_BALANCE;
  const week = Math.max(1, Math.floor((day - 1) / daysPerWeek) + 1);
  return Math.round((baseWeeklyRent * Math.pow(weeklyGrowthMultiplier, week - 1)) / roundStep) * roundStep;
}

export function computeEndlessScore(state) {
  const cum = getCumulativeAnalytics(state);
  const w = ENDLESS_SCORE_BALANCE.weights;
  const daysSurvived = Math.max(1, state.history?.length || state.day || 1);
  const daysPts = daysSurvived * w.perDay;
  const servedPts = (cum.totalServed || 0) * w.perServed;
  const profitPts = Math.max(0, Math.round((cum.netProfit || 0) / w.profitDivisor));
  const mgWins = state.endlessMinigamesWon || 0;
  const minigamePts = mgWins * w.perMinigameWin;
  const branchPts = (state.branches?.length || 0) * w.perBranch;
  const repPts = Math.max(0, (state.percaya || 0) * w.perPercaya + (state.data || 0) * w.perData);
  const total = daysPts + servedPts + profitPts + minigamePts + branchPts + repPts;

  const matchedRank =
    ENDLESS_SCORE_BALANCE.ranks.find((r) => total >= r.minScore) ||
    ENDLESS_SCORE_BALANCE.ranks[ENDLESS_SCORE_BALANCE.ranks.length - 1];
  const { rank, rankTitle, rankColor } = matchedRank;

  return {
    total,
    daysSurvived,
    totalServed: cum.totalServed || 0,
    netProfit: cum.netProfit || 0,
    mgWins,
    mgPlayed: state.endlessMinigamesPlayed || 0,
    branches: state.branches?.length || 0,
    breakdown: { daysPts, servedPts, profitPts, minigamePts, branchPts, repPts },
    rank,
    rankTitle,
    rankColor
  };
}

export function getEndlessLeaderboard() {
  try {
    const raw = localStorage.getItem(ENDLESS_LB_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveEndlessScoreRecord(scoreData, failReason) {
  const list = getEndlessLeaderboard();
  const entry = {
    score: scoreData.total,
    rank: scoreData.rank,
    days: scoreData.daysSurvived,
    served: scoreData.totalServed,
    mgWins: scoreData.mgWins,
    branches: scoreData.branches,
    reason: failReason,
    date: new Date().toLocaleDateString('id-ID')
  };
  list.push(entry);
  list.sort((a, b) => b.score - a.score);
  const top5 = list.slice(0, 5);
  try {
    localStorage.setItem(ENDLESS_LB_KEY, JSON.stringify(top5));
  } catch {
    // ignore storage limits
  }
  return { entry, top5, isNewBest: top5[0] === entry };
}

export function checkEndlessGameOver(state) {
  if (!state || state.mode !== 'sandbox') return { failed: false };
  if (state.kas < 0) {
    return {
      failed: true,
      reason: 'bankrupt',
      headline: 'GULUNG TIKAR — KAS MINUS!',
      detail: `Kas usahamu jatuh ke ${formatRp(state.kas)} setelah potong biaya operasional, gaji karyawan, dan sewa ruko mingguan.`
    };
  }
  if ((state.percaya ?? 0) <= 0) {
    return {
      failed: true,
      reason: 'reputation',
      headline: 'REPUTASI HANCUR — KEDAI DIBOIKOT!',
      detail: 'Skor Percaya pelanggan dan warga anjlok hingga 0. Pelanggan berhenti datang dan usaha terpaksa ditutup.'
    };
  }
  return { failed: false };
}

export function formatRp(num) {
  const n = Math.round(Number(num) || 0);
  const sign = n < 0 ? '-' : '';
  return `${sign}Rp${Math.abs(n).toLocaleString('id-ID')}`;
}

export function createInitialState(mode = 'story') {
  const isSandbox = mode === 'sandbox';

  const stock = isSandbox
    ? { kopi: 10, susu: 10, roti: 8, telur: 5, esgula: 12, cup: 12 }
    : { kopi: 18, susu: 18, roti: 14, telur: 10, esgula: 22, cup: 22 };

  const menuPrices = {};
  const enabledMenus = {};
  for (const m of MENUS) {
    menuPrices[m.id] = m.basePrice;
    enabledMenus[m.id] = Boolean(m.core || (!isSandbox && m.heritage));
  }

  // Big Ambitions: Story Mode starts with basic inherited furniture; Sandbox starts empty + 1 starter table in inventory!
  const placedFurniture = isSandbox
    ? []
    : [
        { uid: 'f_init_1', itemId: 'meja_marmer', col: 1, row: 0 },
        { uid: 'f_init_2', itemId: 'meja_marmer', col: 3, row: 1 },
        { uid: 'f_init_3', itemId: 'meja_marmer', col: 5, row: 0 },
        { uid: 'f_init_4', itemId: 'lampion_peranakan', col: 6, row: 2 }
      ];

  const furnitureInventory = isSandbox
    ? { meja_marmer: 1 } // Hadiah awal dari Paman Hok, pasang sendiri di lantai!
    : {};

  // Employees: Story Mode starts with Kak Siti; Sandbox Mode starts solo (hire your own team!)
  const kakSitiTemplate = EMPLOYEE_ROSTER_POOL.find((e) => e.id === 'kaksiti');
  const employees = isSandbox
    ? []
    : [
        normalizeEmployeeRecord({
          ...JSON.parse(JSON.stringify(kakSitiTemplate)),
          morale: 80,
          currentStamina: TEAM_STATS_BALANCE.defaultCurrentStamina,
          restingToday: false,
          daysWorked: 0
        })
      ];

  // Dynamic Commodity Market initial prices
  const marketPrices = {};
  const marketPrevPrices = {};
  const marketHistory = {};
  for (const ing of INGREDIENTS) {
    marketPrices[ing.id] = ing.baseUnitPrice;
    marketPrevPrices[ing.id] = ing.baseUnitPrice;
    marketHistory[ing.id] = [ing.baseUnitPrice];
  }

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    mode, // 'story' | 'sandbox'
    day: 1,
    phase: 'title',
    kas: isSandbox ? SANDBOX_STARTING_KAS : STARTING_KAS,
    percaya: STARTING_PERCAYA,
    data: STARTING_DATA,
    stock,
    menuPrices,
    enabledMenus,
    // Big Ambitions Interior System
    placedFurniture, // [{ uid, itemId, col, row }] — Seating & Floor Decor only!
    furnitureInventory, // { itemId: count } — Floor items waiting to be placed
    installedUpgrades: {}, // { ketel_pro: 1, toaster_auto: 1, ac_split: 1, ... } — Auto-installed in kitchen/wall/pantry!
    nextFurnUid: 10,
    // Big Ambitions HR System
    employees, // array of hired employee objects
    // Multi-Branch Expansion, Banking & Supplier Tier
    branches: [], // [{ id, managerId: null | empId, openedDay }]
    bankDebt: 0,
    bankLoans: [], // [{ id, productId, name, principal, remaining, dailyInterestRate, takenDay }]
    nextLoanSeq: 0,
    bankInterestRate: CLOSING_BALANCE.defaultBankInterestRate,
    supplierTier: 'standar', // ekonomis | standar | specialty
    // Daily Business Analyst Policy Levers & Root-Cause Case Choice
    policies: {
      portionSop: 'standar',
      channelFocus: 'seimbang',
      happyHour: 'normal'
    },
    baCaseChoice: null,
    // Temporary Marketing Campaigns
    campaigns: {
      brosur_kampus: 0,
      endorse_ojol: 0
    },
    // Dynamic Commodity Market
    marketPrices,
    marketPrevPrices,
    marketHistory,
    marketNews: 'Pasar induk dibuka stabil — pantau harga bahan mentah tiap hari!',
    sandboxWeather: 'normal',
    // Story & Flags
    flags: {
      prunedMenu: false,
      usedCheapIngredients: false,
      cutStaffWage: false,
      kaksitiLeft: false,
      keptBryanCheck: false,
      tookFranchiseLoan: false,
      paidUpeti: false,
      servedContaminated: false,
      ormasFailedCount: 0
    },
    // A Space for the Unbound × Stardew Valley: Character Bonds (1-5 hearts) & Journal Memories!
    bonds: {
      pakhok: 3,
      kaksiti: 3,
      engkong: 3,
      bryan: 1,
      ratna: 2
    },
    journalEntries: [
      {
        day: 1,
        title: 'Bab I — Pulang ke Aroma Kopi Saring',
        text: 'Pagi ini aku berdiri lagi di depan Kedai Kopi Hok Seng. Bau arang dan kopi robusta tua langsung membawa ingatanku ke masa kecil. Cicilan bank Rp5.000.000 tinggal 7 hari lagi, tapi aku yakin data dan ketulusan bisa menyelamatkan rumah ini.'
      }
    ],
    minigameResults: {},
    dayModifiers: {},
    baTaskChoice: null,
    hrTrainCountToday: 0,
    hrTrainedIdsToday: [],
    visitedVips: [],
    pendingDay7Duel: false,
    pendingEndlessMgId: null,
    dashboardTutorialDone: false,
    tutorialProgress: { ...DEFAULT_TUTORIAL_PROGRESS },
    tutorialAutoDisabled: false,
    dayStartSnapshot: null,
    preOpsSnapshot: null,
    dailyLedger: null,
    history: [],
    // Hardcore Endless / Sandbox Score-Attack Telemetry
    endlessScore: 0,
    endlessMinigamesWon: 0,
    endlessMinigamesPlayed: 0,
    endlessDaysSinceMg: 0,
    lastEndlessMgId: null
  };
}

export function getDayConfig(day, state = null) {
  if (state && state.mode === 'sandbox') {
    const week = Math.floor((day - 1) / 7) + 1;
    const isRentDay = day % 7 === 0;
    const weeklyRent = getEndlessWeeklyRent(day);
    return {
      day,
      title: `Minggu ${week} • Hari ${day} (Mode Endless Hardcore)`,
      weather: state.sandboxWeather || 'normal',
      taxMultiplier: {},
      closeHour: 17,
      minigameId: null,
      minigameTiming: null,
      isRentDay,
      weeklyRent,
      baTask: null
    };
  }
  return DAYS_CONFIG[Math.min(Math.max(day - 1, 0), DAYS_CONFIG.length - 1)];
}

export function rollDailyMarket(state) {
  const dayCfg = getDayConfig(state.day, state);
  const mb = MARKET_BALANCE;
  const weekNum = Math.floor((state.day - 1) / mb.daysPerWeek) + 1;

  // In Sandbox mode, roll dynamic weather each day
  if (state.mode === 'sandbox') {
    const r = Math.random();
    state.sandboxWeather =
      r < mb.sandboxWeatherThresholds.normalMax
        ? 'normal'
        : r < mb.sandboxWeatherThresholds.rainMax
          ? 'rain'
          : 'hot';
  }

  // Pick a daily market news event (or Day 5 GDD import tax headline)
  let newsObj = MARKET_NEWS_POOL[Math.floor(Math.random() * MARKET_NEWS_POOL.length)];
  if (state.mode === 'story' && state.day === 5) {
    newsObj = {
      text: '🚨 LONJAKAN PAJAK IMPOR +40%! Tarif cukai Biji Kopi & Susu melonjak tajam hari ini!',
      shifts: { ...mb.storyDay5TaxShifts }
    };
  } else if (state.mode === 'story' && state.day === 1) {
    newsObj = {
      text: 'Pasar induk pagi hari stabil. Manfaatkan harga normal untuk restok awal!',
      shifts: {}
    };
  } else if (state.day > 1 && state.day % mb.daysPerWeek === 1) {
    const amp = mb.weeklyCycleShiftAmplitudes;
    newsObj = {
      text: `📅 SIKLUS MINGGU KE-${weekNum}: Pemasok grosir memperbarui daftar harga komoditas mingguan!`,
      shifts: {
        kopi: (Math.random() - 0.5) * amp.kopi,
        susu: (Math.random() - 0.5) * amp.susu,
        telur: (Math.random() - 0.5) * amp.telur
      }
    };
  }

  state.marketNews = newsObj.text;

  for (const ing of INGREDIENTS) {
    const prev = state.marketPrices[ing.id] || ing.baseUnitPrice;
    state.marketPrevPrices[ing.id] = prev;

    // Mean-reverting random walk + news shift + weekly sinusoidal wave + GDD tax
    // Hardcore Endless amplifies commodity price swings & gradual inflation per week!
    const volScale = state.mode === 'sandbox' ? mb.volScale.sandbox : mb.volScale.story;
    const endlessInflation =
      state.mode === 'sandbox'
        ? Math.min(mb.endlessInflationCap, (weekNum - 1) * mb.endlessInflationPerWeek)
        : 0;
    const meanPull = (ing.baseUnitPrice * (1 + endlessInflation) - prev) * mb.meanPullFactor;
    const randomSwing = (Math.random() * 2 - 1) * ing.volatility * volScale * ing.baseUnitPrice;
    const weekWave = Math.sin((state.day + ing.id.length) * mb.weekWaveFreq) * mb.weekWaveAmp * ing.baseUnitPrice;
    const newsDelta = (newsObj.shifts[ing.id] || 0) * ing.baseUnitPrice;

    let nextPrice = prev + meanPull + randomSwing + weekWave + newsDelta;

    // Story mode GDD tax multipliers on specific days
    if (state.mode === 'story' && dayCfg.taxMultiplier && dayCfg.taxMultiplier[ing.id]) {
      nextPrice = ing.baseUnitPrice * dayCfg.taxMultiplier[ing.id] + randomSwing * mb.storyTaxRandomFactor;
    }

    const minP = ing.baseUnitPrice * ing.minMult;
    const maxP = ing.baseUnitPrice * ing.maxMult;
    nextPrice = Math.max(minP, Math.min(maxP, nextPrice));
    nextPrice = Math.round(nextPrice / mb.priceRoundStep) * mb.priceRoundStep;

    state.marketPrices[ing.id] = nextPrice;
    if (!state.marketHistory[ing.id]) state.marketHistory[ing.id] = [];
    state.marketHistory[ing.id].push(nextPrice);
    if (state.marketHistory[ing.id].length > mb.historyMaxDays) state.marketHistory[ing.id].shift();
  }
}

export function getIngredientUnitCost(state, ingId) {
  let price = state.marketPrices?.[ingId];
  if (!price) {
    const ing = INGREDIENTS.find((i) => i.id === ingId);
    price = ing ? ing.baseUnitPrice : 1500;
  }
  const tier = SUPPLIER_TIERS.find((t) => t.id === (state.supplierTier || 'standar')) || SUPPLIER_TIERS[1];
  price = Math.round((price * tier.priceMult) / 50) * 50;
  if (ingId === 'kopi' && state.dayModifiers?.cheapKopiToday) {
    price = Math.round((price * PREP_BALANCE.baTasks.day3.cheapKopiPriceMult) / MARKET_BALANCE.priceRoundStep) * MARKET_BALANCE.priceRoundStep;
  }
  const bondFx = getBondEffects(state);
  if (bondFx.ingredientCostDiscount > 0) {
    price = Math.max(
      MARKET_BALANCE.priceRoundStep,
      Math.round((price * (1 - bondFx.ingredientCostDiscount)) / MARKET_BALANCE.priceRoundStep) * MARKET_BALANCE.priceRoundStep
    );
  }
  return price;
}

export function getPortionSop(state) {
  return (
    BUSINESS_POLICIES.portionSop.find((p) => p.id === (state.policies?.portionSop || 'standar')) ||
    BUSINESS_POLICIES.portionSop[1]
  );
}

export function getMenuIngredientUsage(state, menu, isTakeOut = false) {
  if (!menu || !menu.recipe) return {};
  const sop = getPortionSop(state);
  const mult = sop.hppMult || 1.0;
  const usage = {};
  for (const [ingId, qty] of Object.entries(menu.recipe)) {
    usage[ingId] = Math.round(qty * mult * 100) / 100;
  }
  if (isTakeOut) {
    usage.cup = (usage.cup || 0) + 1;
  }
  return usage;
}

// Formula GDD 6.2: HPP_menu = SUM(BahanBaku_i * HargaBeli_i) + Packaging(jika Take-out)
export function calculateMenuHPP(state, menuId, isTakeOut = false) {
  const menu = MENUS.find((m) => m.id === menuId);
  if (!menu) return 0;
  const furnEff = getFurnitureEffects(state);
  const usage = getMenuIngredientUsage(state, menu, isTakeOut);
  let total = 0;
  for (const [ingId, qty] of Object.entries(usage)) {
    let unit = getIngredientUnitCost(state, ingId);
    if (ingId === 'kopi' && furnEff.coffeeHppDiscount > 0) {
      unit = Math.round(unit * (1 - furnEff.coffeeHppDiscount));
    }
    total += qty * unit;
  }
  return Math.round(total);
}

// Formula GDD 6.2: Margin = (Harga Jual - HPP) / Harga Jual * 100%
export function calculateMenuMargin(state, menuId, isTakeOut = false) {
  const price = state.menuPrices[menuId] || 0;
  const hpp = calculateMenuHPP(state, menuId, isTakeOut);
  if (price <= 0) return 0;
  return ((price - hpp) / price) * 100;
}

// Aggregate effects of all placed floor furniture AND auto-installed kitchen/wall/counter upgrades!
export function getFurnitureEffects(state) {
  const eff = {
    tableSlots: [], // each table slot customers can sit at
    totalSeats: 0,
    drinkSpeedBonus: 0,
    foodSpeedBonus: 0,
    wasteReduction: 0,
    comfortBonus: 0,
    tasteBonus: 0,
    hotTipBonus: 0,
    trafficBonus: 0,
    takeOutBoost: 0,
    dailyUpkeep: 0,
    hasAC: false,
    hasToaster: false,
    hasOjolBooth: false,
    hasKetelPro: false,
    hasFreezer: false,
    hasWifi: false,
    hasRoaster: false,
    hasPosQris: false,
    hasCctv: false,
    coffeeHppDiscount: 0,
    illegalReduction: 0
  };

  const applyDef = (def) => {
    eff.dailyUpkeep += def.dailyUpkeep || 0;
    eff.drinkSpeedBonus += def.drinkSpeedBonus || 0;
    eff.foodSpeedBonus += def.foodSpeedBonus || 0;
    eff.wasteReduction = Math.min(0.75, eff.wasteReduction + (def.wasteReduction || 0));
    eff.comfortBonus += def.comfortBonus || 0;
    eff.tasteBonus += def.tasteBonus || 0;
    eff.hotTipBonus += def.hotTipBonus || 0;
    eff.trafficBonus += def.trafficBonus || 0;
    eff.takeOutBoost += def.takeOutBoost || 0;
    eff.coffeeHppDiscount = Math.min(0.3, eff.coffeeHppDiscount + (def.coffeeHppDiscount || 0));
    eff.illegalReduction = Math.min(0.6, eff.illegalReduction + (def.illegalReduction || 0));
    if (def.id === 'ac_split') eff.hasAC = true;
    if (def.id === 'toaster_auto') eff.hasToaster = true;
    if (def.id === 'booth_ojol') eff.hasOjolBooth = true;
    if (def.id === 'ketel_pro') eff.hasKetelPro = true;
    if (def.id === 'kulkas_freezer') eff.hasFreezer = true;
    if (def.id === 'wifi_colokan') eff.hasWifi = true;
    if (def.id === 'mesin_roaster') eff.hasRoaster = true;
    if (def.id === 'sistem_pos_qris') eff.hasPosQris = true;
    if (def.id === 'cctv_keamanan') eff.hasCctv = true;
  };

  for (const placed of state.placedFurniture || []) {
    const def = FURNITURE_CATALOG.find((f) => f.id === placed.itemId);
    if (!def) continue;
    applyDef(def);

    if (def.isTable) {
      eff.totalSeats += def.seats || 2;
      // 1 table slot for 2-seat table/sofa, 2 slots for 4-seat communal table
      const slotCount = def.seats >= 4 ? 2 : 1;
      for (let s = 0; s < slotCount; s++) {
        eff.tableSlots.push({
          uid: `${placed.uid}_${s}`,
          placedUid: placed.uid,
          itemId: placed.itemId,
          col: placed.col,
          row: placed.row,
          subIndex: s,
          totalSub: slotCount
        });
      }
    }
  }

  for (const [id, count] of Object.entries(state.installedUpgrades || {})) {
    const def = FURNITURE_CATALOG.find((f) => f.id === id);
    if (!def || !count) continue;
    for (let i = 0; i < count; i++) {
      applyDef(def);
    }
  }

  return eff;
}

export function getTableCapacity(state) {
  const eff = getFurnitureEffects(state);
  let slots = eff.tableSlots.length;
  if (state.dayModifiers?.halfTablesBlocked) {
    slots = Math.max(1, Math.floor(slots / 2));
  }
  return slots;
}

export function getDailyPayroll(state) {
  return (state.employees || []).reduce((sum, emp) => sum + (emp.dailyWage || 0), 0);
}

export function getEmployeeRoleSpec(emp) {
  let roleType = emp?.roleType;
  if (!roleType && emp?.id) {
    const tpl = EMPLOYEE_ROSTER_POOL.find((r) => r.id === emp.id);
    roleType = tpl?.roleType;
  }
  return ROLE_SPECIALIZATIONS[roleType] || ROLE_SPECIALIZATIONS.barista;
}

export function normalizeEmployeeRecord(emp) {
  if (!emp || typeof emp !== 'object') return emp;
  const tb = TEAM_STATS_BALANCE;
  const tpl = EMPLOYEE_ROSTER_POOL.find((e) => e.id === emp.id);
  if (tpl) {
    if (!emp.portrait || (tpl.fallbackPortrait && emp.portrait === tpl.fallbackPortrait)) {
      emp.portrait = tpl.portrait;
    }
    if (tpl.fallbackPortrait) {
      emp.fallbackPortrait = tpl.fallbackPortrait;
    }
  }
  const spec = getEmployeeRoleSpec(emp);
  emp.roleType = spec.id;
  if (!Number.isFinite(Number(emp.currentStamina))) {
    emp.currentStamina = tb.defaultCurrentStamina;
  } else {
    emp.currentStamina = Math.max(0, Math.min(100, Math.round(Number(emp.currentStamina))));
  }
  if (!Number.isFinite(Number(emp.morale))) {
    emp.morale = tb.defaultMorale;
  } else {
    emp.morale = Math.max(0, Math.min(100, Math.round(Number(emp.morale))));
  }
  emp.restingToday = Boolean(emp.restingToday);
  emp.daysWorked = Math.max(0, Math.round(Number(emp.daysWorked) || 0));
  return emp;
}

export function getEmployeeConditionFactor(emp) {
  const tb = TEAM_STATS_BALANCE;
  const stamina = Number.isFinite(Number(emp?.currentStamina))
    ? Math.max(0, Math.min(100, Number(emp.currentStamina)))
    : tb.defaultCurrentStamina;
  const morale = Number.isFinite(Number(emp?.morale))
    ? Math.max(0, Math.min(100, Number(emp.morale)))
    : tb.defaultMorale;

  const staminaMult =
    stamina >= tb.staminaPenaltyBelow
      ? 1.0
      : tb.staminaFloorMult + (stamina / tb.staminaPenaltyBelow) * (1 - tb.staminaFloorMult);

  let moraleMult = 1.0;
  if (morale < tb.moralePenaltyBelow) {
    moraleMult = tb.moraleFloorMult + (morale / tb.moralePenaltyBelow) * (1 - tb.moraleFloorMult);
  } else if (morale > tb.moraleBonusAbove) {
    moraleMult = 1 + ((morale - tb.moraleBonusAbove) / (100 - tb.moraleBonusAbove)) * tb.moraleBonusMax;
  }

  const conditionMult = Math.max(0.45, Math.min(1.12, staminaMult * moraleMult));
  const tier = stamina < tb.overworkStaminaThreshold || morale < 45 ? 'exhausted' : stamina < tb.staminaPenaltyBelow || morale < tb.moralePenaltyBelow ? 'tired' : 'fit';
  const label = tier === 'exhausted' ? 'Kelelahan' : tier === 'tired' ? 'Lelah' : 'Bugar';
  return { stamina, morale, staminaMult, moraleMult, conditionMult, tier, label };
}

// Aggregate real stats, stamina/morale condition & data-driven role specializations at Main Shop (Cabang 1)
export function getTeamStats(state) {
  const tb = TEAM_STATS_BALANCE;
  const caps = tb.roleCaps;
  const mainShopEmps = (state.employees || []).filter((e) => !e.assignedBranch);
  const restingCount = mainShopEmps.filter((e) => e.restingToday).length;
  const emps = mainShopEmps.filter((e) => !e.restingToday);

  if (emps.length === 0) {
    return {
      count: 0,
      ...tb.soloFallback,
      restingCount,
      activeRoles: []
    };
  }

  let effSpeedSum = 0;
  let effQualitySum = 0;
  let effServiceSum = 0;
  let staminaSum = 0;
  let moraleSum = 0;
  let condSum = 0;

  let drinkSpeedBonus = 0;
  let foodSpeedBonus = 0;
  let takeOutSpeedBonus = 0;
  let patienceBonusPct = 0;
  let tipBonusRate = 0;
  let tableTurnoverBonus = 0;
  let wasteReduction = 0;
  let teamSpeedMultAdd = 0;
  let qualityRoleBonus = 0;
  let staminaDrainReduction = 0;
  let moraleDecayReduction = 0;
  const activeRoleMap = new Map();

  for (const e of emps) {
    const cond = getEmployeeConditionFactor(e);
    effSpeedSum += (e.stats?.speed || 60) * cond.conditionMult;
    effQualitySum += (e.stats?.quality || 65) * cond.conditionMult;
    effServiceSum += (e.stats?.service || 65) * cond.conditionMult;
    staminaSum += cond.stamina;
    moraleSum += cond.morale;
    condSum += cond.conditionMult;

    const spec = getEmployeeRoleSpec(e);
    if (spec) {
      drinkSpeedBonus += spec.drinkSpeedBonus || 0;
      foodSpeedBonus += spec.foodSpeedBonus || 0;
      takeOutSpeedBonus += spec.takeOutSpeedBonus || 0;
      patienceBonusPct += spec.patienceBonusPct || 0;
      tipBonusRate += spec.tipBonusRate || 0;
      tableTurnoverBonus += spec.tableTurnoverBonus || 0;
      wasteReduction += spec.wasteReduction || 0;
      teamSpeedMultAdd += spec.teamSpeedMultAdd || 0;
      qualityRoleBonus += spec.qualityBonus || 0;
      staminaDrainReduction += spec.staminaDrainReduction || 0;
      moraleDecayReduction += spec.moraleDecayReduction || 0;
      if (!activeRoleMap.has(spec.id)) {
        activeRoleMap.set(spec.id, { ...spec, count: 1 });
      } else {
        activeRoleMap.get(spec.id).count += 1;
      }
    }
  }

  drinkSpeedBonus = Math.min(caps.drinkSpeedBonus, drinkSpeedBonus);
  foodSpeedBonus = Math.min(caps.foodSpeedBonus, foodSpeedBonus);
  takeOutSpeedBonus = Math.min(caps.takeOutSpeedBonus, takeOutSpeedBonus);
  patienceBonusPct = Math.min(caps.patienceBonusPct, patienceBonusPct);
  tipBonusRate = Math.min(caps.tipBonusRate, tipBonusRate);
  tableTurnoverBonus = Math.min(caps.tableTurnoverBonus, tableTurnoverBonus);
  wasteReduction = Math.min(caps.wasteReduction, wasteReduction);
  const bondFx = getBondEffects(state);
  teamSpeedMultAdd = Math.min(caps.teamSpeedMultAdd, teamSpeedMultAdd + (bondFx.teamSpeedBonus || 0));
  staminaDrainReduction = Math.min(caps.staminaDrainReduction, staminaDrainReduction);
  moraleDecayReduction = Math.min(caps.moraleDecayReduction, moraleDecayReduction + (bondFx.moraleDecayReduction || 0));

  const avgSpeed = effSpeedSum / emps.length;
  const avgQuality = effQualitySum / emps.length;
  const avgService = effServiceSum / emps.length;
  const avgCond = condSum / emps.length;

  const headcountBonus = Math.min(tb.headcountBonusMax, emps.length * tb.headcountBonusPerStaff);
  const rawSpeedMult =
    (tb.baseSpeedMult + headcountBonus + ((avgSpeed - tb.speedBaseline) / tb.speedDivisor) * tb.speedScale + teamSpeedMultAdd) *
    Math.min(1.06, Math.max(0.65, avgCond));

  return {
    count: emps.length,
    restingCount,
    speedMult: Math.max(tb.minSpeedMult, Math.min(tb.maxSpeedMult, rawSpeedMult)),
    qualityBonus: Math.round((avgQuality - tb.qualityBaseline) * tb.qualityScale + qualityRoleBonus),
    serviceBonus: Math.round((avgService - tb.serviceBaseline) * tb.serviceScale),
    wasteReduction,
    avgSpeed: Math.round(avgSpeed),
    avgQuality: Math.round(avgQuality),
    avgService: Math.round(avgService),
    avgStamina: Math.round(staminaSum / emps.length),
    avgMorale: Math.round(moraleSum / emps.length),
    avgConditionPct: Math.round(avgCond * 100),
    drinkSpeedBonus,
    foodSpeedBonus,
    takeOutSpeedBonus,
    patienceBonusPct,
    tipBonusRate,
    tableTurnoverBonus,
    staminaDrainReduction,
    moraleDecayReduction,
    activeRoles: [...activeRoleMap.values()]
  };
}

export function getBranchDailyProjection(state, branchRec) {
  const def = BRANCH_CATALOG.find((b) => b.id === branchRec.id);
  if (!def) {
    return {
      rev: 0,
      cogs: 0,
      opex: 0,
      net: 0,
      cogsRatioPct: 0,
      priceIndexPct: 100,
      weatherMult: 1,
      weatherName: 'Cerah',
      demandMult: 1,
      roleFitLabel: 'Tutup',
      preferredRolesLabel: '-',
      managerName: 'Tutup',
      efficiencyPct: 0,
      effLabel: 'Tutup'
    };
  }
  const bb = BRANCH_BALANCE;
  const activeMenus = MENUS.filter((m) => state.enabledMenus?.[m.id]);
  const menusToUse = activeMenus.length > 0 ? activeMenus : MENUS;
  const takeOutRatio = def.takeOutRatio ?? 0.5;

  // 1. Live menu price index & persona-specific price elasticity
  let basePriceSum = 0;
  let curPriceSum = 0;
  let weightedHppSum = 0;
  for (const m of menusToUse) {
    basePriceSum += m.basePrice || 18000;
    curPriceSum += state.menuPrices?.[m.id] ?? m.basePrice;
    const hppIn = calculateMenuHPP(state, m.id, false);
    const hppOut = calculateMenuHPP(state, m.id, true);
    weightedHppSum += hppIn * (1 - takeOutRatio) + hppOut * takeOutRatio;
  }
  const avgBasePrice = basePriceSum / menusToUse.length;
  const avgCurPrice = curPriceSum / menusToUse.length;
  const avgMenuHpp = weightedHppSum / menusToUse.length;

  const priceIndex = avgBasePrice > 0 ? avgCurPrice / avgBasePrice : 1;
  const persona = PERSONAS[def.primaryPersona] || PERSONAS.pekerja;
  const sensitivity = persona?.priceSensitivity ?? 1.0;
  const pDiff = priceIndex - 1;
  const rawDemandMult =
    pDiff >= 0
      ? 1 - pDiff * sensitivity * bb.priceRiseElasticityScale
      : 1 + -pDiff * sensitivity * bb.priceDiscountElasticityScale;
  const demandMult = Math.max(bb.minDemandMult, Math.min(bb.maxDemandMult, rawDemandMult));

  // 2. Real dynamic HPP ratio driven by marketPrices, supplierTier, portionSop & menuPrices (replaces fixed 0.32!)
  const realCogsRatio = Math.max(
    bb.minCogsRatio,
    Math.min(bb.maxCogsRatio, (avgMenuHpp * bb.branchSupplyOverheadMult) / Math.max(1, avgCurPrice))
  );

  // 3. Daily weather & relevant campaign / market modifiers
  const dayCfg = getDayConfig(state.day, state);
  const weatherId = dayCfg?.weather || 'normal';
  const weatherDef = WEATHER_TYPES[weatherId] || WEATHER_TYPES.normal;
  const branchWeatherMap = bb.weatherMultsByBranch?.[def.id] || {};
  const weatherMult = branchWeatherMap[weatherId] ?? 1.0;

  let campaignMult = 1.0;
  if (def.id === 'cabang_kampus') {
    if ((state.campaigns?.brosur_kampus || 0) > 0) campaignMult += bb.campaignBonuses.kampusBrosur;
    if (state.dayModifiers?.promoEsKampus) campaignMult += bb.campaignBonuses.kampusPromoEs;
  } else if (def.id === 'cabang_cloud') {
    if ((state.campaigns?.endorse_ojol || 0) > 0) campaignMult += bb.campaignBonuses.cloudOjolEndorse;
  }

  // 4. Manager stats, stamina/morale condition & role fit specialization
  const mgr = (state.employees || []).find((e) => e.assignedBranch === branchRec.id);
  const prefRoles = def.preferredRoles || [];
  const secRoles = def.secondaryRoles || [];
  const preferredRolesLabel = prefRoles
    .map((r) => ROLE_SPECIALIZATIONS[r]?.label || r)
    .join(' / ');

  let managerMult = bb.autopilotMult;
  let roleFitLabel = 'Autopilot';
  if (mgr) {
    const cond = getEmployeeConditionFactor(mgr);
    const spec = getEmployeeRoleSpec(mgr);
    const roleId = spec?.id || 'barista';
    let roleFitMult = bb.roleFitMults.mismatch;
    if (prefRoles.includes(roleId)) {
      roleFitMult = bb.roleFitMults.preferred;
      roleFitLabel = `⭐ Cocok Ideal (+${Math.round((roleFitMult - 1) * 100)}%)`;
    } else if (secRoles.includes(roleId)) {
      roleFitMult = bb.roleFitMults.secondary;
      roleFitLabel = `✔ Cukup Cocok (+${Math.round((roleFitMult - 1) * 100)}%)`;
    } else {
      roleFitLabel = `⚠ Kurang Cocok (${Math.round((roleFitMult - 1) * 100)}%)`;
    }
    const statScore = ((mgr.stats?.speed || 65) + (mgr.stats?.quality || 65) + (mgr.stats?.service || 65)) / bb.managerStatsDivisor;
    const baseMgrMult = bb.managerBaseMult + statScore * bb.managerStatsScale;
    managerMult = baseMgrMult * roleFitMult * Math.min(1.06, Math.max(0.68, cond.conditionMult));
  }

  const volumeMult = managerMult * weatherMult * demandMult * campaignMult;
  const rev = Math.max(0, Math.round((def.baseDailyRev * volumeMult * priceIndex) / bb.roundStep) * bb.roundStep);
  const cogs = Math.round((rev * realCogsRatio) / bb.roundStep) * bb.roundStep;
  const opex = def.baseDailyOpex;
  const net = rev - cogs - opex;

  return {
    rev,
    cogs,
    opex,
    net,
    cogsRatioPct: Math.round(realCogsRatio * 100),
    priceIndexPct: Math.round(priceIndex * 100),
    weatherMult,
    weatherName: `${weatherDef.icon} ${weatherDef.name}`,
    demandMult,
    roleFitLabel,
    preferredRolesLabel,
    managerName: mgr ? mgr.name : `Autopilot (${Math.round(bb.autopilotMult * 100)}%)`,
    efficiencyPct: Math.round(volumeMult * 100)
  };
}

// Bank Credit Limit & Per-Contract Loan Helpers (prevents unlimited borrowing & interest rate overwrite)
export function getLoanCreditLimit(state) {
  const b = BANK_LOAN_BALANCE;
  const bondFx = getBondEffects(state);
  const bonus = bondFx.loanCreditLimitBonus || 0;
  if (state?.mode === 'sandbox') {
    const branchCount = state.branches?.length || 0;
    return Math.min(b.endlessMaxDebtCap, b.endlessBaseMaxDebt + branchCount * b.endlessPerBranchBonus + bonus);
  }
  return b.storyMaxDebt + bonus;
}

export function ensureBankLoansMigrated(state) {
  if (!state) return [];
  if (!Array.isArray(state.bankLoans)) {
    const legacyDebt = Math.max(0, Math.round(state.bankDebt || 0));
    if (legacyDebt > 0) {
      state.bankLoans = [
        {
          id: 'loan_legacy_1',
          productId: 'legacy',
          name: 'Pinjaman Bank Aktif',
          principal: legacyDebt,
          remaining: legacyDebt,
          dailyInterestRate: state.bankInterestRate ?? CLOSING_BALANCE.defaultBankInterestRate,
          takenDay: 1
        }
      ];
    } else {
      state.bankLoans = [];
    }
  }
  state.bankLoans = state.bankLoans.filter((l) => (l?.remaining || 0) > 0);
  const total = state.bankLoans.reduce((sum, l) => sum + Math.max(0, Math.round(l.remaining || 0)), 0);
  state.bankDebt = total;
  if (total > 0) {
    const weightedInterest = state.bankLoans.reduce(
      (sum, l) => sum + Math.max(0, Math.round(l.remaining || 0)) * (l.dailyInterestRate ?? CLOSING_BALANCE.defaultBankInterestRate),
      0
    );
    state.bankInterestRate = weightedInterest / total;
  } else {
    state.bankInterestRate = CLOSING_BALANCE.defaultBankInterestRate;
  }
  return state.bankLoans;
}

export function getTotalBankDebt(state) {
  if (!state) return 0;
  if (Array.isArray(state.bankLoans)) {
    return state.bankLoans.reduce((sum, l) => sum + Math.max(0, Math.round(l?.remaining || 0)), 0);
  }
  return Math.max(0, Math.round(state.bankDebt || 0));
}

export function getDailyBankInterest(state) {
  if (!state) return 0;
  if (Array.isArray(state.bankLoans) && state.bankLoans.length > 0) {
    return state.bankLoans.reduce(
      (sum, l) => sum + Math.round(Math.max(0, l?.remaining || 0) * (l?.dailyInterestRate ?? CLOSING_BALANCE.defaultBankInterestRate)),
      0
    );
  }
  const legacyDebt = Math.max(0, Math.round(state.bankDebt || 0));
  if (legacyDebt > 0) {
    return Math.round(legacyDebt * (state.bankInterestRate ?? CLOSING_BALANCE.defaultBankInterestRate));
  }
  return 0;
}

export function takeBankLoan(state, loanProduct) {
  ensureBankLoansMigrated(state);
  const creditLimit = getLoanCreditLimit(state);
  const currentDebt = getTotalBankDebt(state);
  const remainingLimit = Math.max(0, creditLimit - currentDebt);
  if (!loanProduct || (loanProduct.amount || 0) <= 0 || currentDebt + loanProduct.amount > creditLimit) {
    return { ok: false, reason: 'limit_exceeded', creditLimit, currentDebt, remainingLimit };
  }
  state.nextLoanSeq = (state.nextLoanSeq || 0) + 1;
  const bondFx = getBondEffects(state);
  const baseRate = loanProduct.dailyInterestRate ?? CLOSING_BALANCE.defaultBankInterestRate;
  const effectiveRate = Math.round(baseRate * (1 - (bondFx.loanInterestDiscount || 0)) * 10000) / 10000;
  const contract = {
    id: `loan_d${state.day || 1}_${state.nextLoanSeq}`,
    productId: loanProduct.id,
    name: loanProduct.name,
    principal: loanProduct.amount,
    remaining: loanProduct.amount,
    dailyInterestRate: effectiveRate,
    takenDay: state.day || 1
  };
  state.bankLoans.push(contract);
  ensureBankLoansMigrated(state);
  recordCashTransaction(state, 'loan', loanProduct.amount, `Pencairan Pinjaman: ${loanProduct.name}`);
  return {
    ok: true,
    contract,
    creditLimit,
    currentDebt: state.bankDebt,
    remainingLimit: Math.max(0, creditLimit - state.bankDebt)
  };
}

export function repayBankLoan(state, maxAmount) {
  ensureBankLoansMigrated(state);
  const currentDebt = getTotalBankDebt(state);
  const affordable = Math.max(0, Math.floor(state.kas || 0));
  const targetPay = Math.min(Math.max(0, Math.round(Number(maxAmount) || 0)), currentDebt, affordable);
  if (targetPay <= 0) {
    return { ok: false, paid: 0, remainingDebt: currentDebt };
  }
  // Pay down highest-interest contracts first (avalanche repayment)
  const ordered = [...state.bankLoans].sort(
    (a, b) => (b.dailyInterestRate || 0) - (a.dailyInterestRate || 0) || (a.takenDay || 1) - (b.takenDay || 1)
  );
  let left = targetPay;
  for (const loan of ordered) {
    if (left <= 0) break;
    const chunk = Math.min(left, loan.remaining);
    loan.remaining = Math.max(0, loan.remaining - chunk);
    left -= chunk;
  }
  ensureBankLoansMigrated(state);
  const note = state.bankDebt === 0 ? 'Pelunasan Utang Bank' : 'Cicilan Utang Bank';
  recordCashTransaction(state, 'loan', -targetPay, note);
  return { ok: true, paid: targetPay, remainingDebt: state.bankDebt };
}

// Deep BA Tool: Break-Even Point (BEP) & Fixed Cost Analysis
export function calculateBreakEvenAnalysis(state) {
  const furnEff = getFurnitureEffects(state);
  const payroll = getDailyPayroll(state);
  const mainShopRentProRata =
    state.mode === 'sandbox' ? Math.round(getEndlessWeeklyRent(state.day) / ENDLESS_RENT_BALANCE.daysPerWeek) : 0;
  const branchRentProRata = (state.branches || []).reduce((sum, br) => {
    const def = BRANCH_CATALOG.find((b) => b.id === br.id);
    if (!def || !def.weeklyRent) return sum;
    return sum + Math.round(def.weeklyRent / CLOSING_BALANCE.rentCycleDays);
  }, 0);
  const rentProRata = mainShopRentProRata + branchRentProRata;
  const dailyInterest = getDailyBankInterest(state);
  const fixedDailyCost = DAILY_BASE_OPEX + furnEff.dailyUpkeep + payroll + rentProRata + dailyInterest;

  const activeMenus = MENUS.filter((m) => state.enabledMenus[m.id]);
  let sumMarginRp = 0;
  let sumPrice = 0;
  for (const m of activeMenus) {
    const p = state.menuPrices[m.id] || m.basePrice;
    const hpp = calculateMenuHPP(state, m.id, false);
    sumPrice += p;
    sumMarginRp += Math.max(1000, p - hpp);
  }
  const avgPrice = activeMenus.length ? Math.round(sumPrice / activeMenus.length) : 18000;
  const avgContributionMargin = activeMenus.length ? Math.round(sumMarginRp / activeMenus.length) : 11000;
  const bepUnits = Math.ceil(fixedDailyCost / Math.max(1000, avgContributionMargin));
  const bepRevenue = bepUnits * avgPrice;

  return {
    baseOpex: DAILY_BASE_OPEX,
    furnitureUpkeep: furnEff.dailyUpkeep,
    payroll,
    mainShopRentProRata,
    branchRentProRata,
    rentProRata,
    dailyInterest,
    fixedDailyCost,
    avgPrice,
    avgContributionMargin,
    bepUnits,
    bepRevenue
  };
}

// Deep BA Tool: Weather-Adjusted Stock Demand Forecast
export function calculateStockForecast(state) {
  const dayCfg = getDayConfig(state.day, state);
  const weather = WEATHER_TYPES[dayCfg.weather] || WEATHER_TYPES.normal;
  const furnEff = getFurnitureEffects(state);
  const sf = STOCK_FORECAST_BALANCE;
  const isHalfDay = dayCfg.closeHour <= sf.halfDayCloseHour;

  let expectedCustomers = isHalfDay ? sf.baseCustomers.halfDay : sf.baseCustomers.fullDay;
  expectedCustomers *= 1 + furnEff.trafficBonus;
  if (state.campaigns.brosur_kampus > 0) expectedCustomers *= sf.multipliers.brosurKampus;
  if (state.campaigns.endorse_ojol > 0) expectedCustomers *= sf.multipliers.endorseOjol;
  if (furnEff.hasOjolBooth) expectedCustomers *= sf.multipliers.ojolBooth;
  expectedCustomers = Math.round(expectedCustomers);

  // Estimate ingredient usage ratios based on weather
  const warmBias = sf.warmBias[weather.id] ?? sf.warmBias.normal;
  const coldBias = sf.coldBias[weather.id] ?? sf.coldBias.normal;
  const takeOutRatio = Math.min(
    sf.maxTakeOutRatio,
    weather.takeOutRatio + (state.campaigns.endorse_ojol > 0 ? sf.endorseOjolTakeOutAdd : 0)
  );
  const r = sf.ingredientRatios;

  const needed = {
    kopi: Math.round(expectedCustomers * r.kopi),
    susu: Math.round(expectedCustomers * r.susu),
    roti: Math.round(expectedCustomers * r.roti * warmBias),
    telur: Math.round(expectedCustomers * r.telur * warmBias),
    esgula: Math.round(expectedCustomers * (r.esgulaColdCoeff * coldBias + r.esgulaBaseCoeff)),
    cup: Math.round(expectedCustomers * takeOutRatio)
  };

  return { expectedCustomers, needed };
}

export function createDailyLedger(state) {
  const furnEff = getFurnitureEffects(state);
  const payroll = getDailyPayroll(state);
  const menuStats = {};
  for (const m of MENUS) {
    menuStats[m.id] = {
      id: m.id,
      name: m.name,
      sold: 0,
      dineInSold: 0,
      takeOutSold: 0,
      revenue: 0,
      cogs: 0,
      lostStock: 0
    };
  }
  return {
    day: state.day,
    weather: getDayConfig(state.day, state).weather,
    kasStart: state.kas,
    kasEnd: state.kas,
    revenue: 0,
    tips: 0,
    vipBonus: 0,
    cogs: 0,
    restockSpent: 0,
    opex: DAILY_BASE_OPEX + furnEff.dailyUpkeep,
    payroll,
    rentPaid: 0,
    interestPaid: 0,
    branchNetProfit: 0,
    branchBreakdown: [],
    illegalSurcharges: 0,
    illegalBreakdown: [],
    wasteCost: 0,
    wasteDetails: [],
    cashTransactions: [],
    cashByCategory: {},
    servedCount: 0,
    dineInCount: 0,
    takeOutCount: 0,
    lostCount: 0,
    angryCount: 0,
    menuStats,
    satisfactionScore: 85,
    tasteScore: 85,
    speedScore: 85,
    comfortScore: 85,
    minigameWon: null
  };
}

// Unified Cash Transaction Layer: every change to state.kas MUST go through here!
export function recordCashTransaction(state, category, amount, note = '') {
  const delta = Math.round(Number(amount) || 0);
  if (!state) return { amount: 0, balanceAfter: 0 };
  if (!state.dailyLedger) {
    state.dailyLedger = createDailyLedger(state);
  }
  const ledger = state.dailyLedger;
  if (!Array.isArray(ledger.cashTransactions)) ledger.cashTransactions = [];
  if (!ledger.cashByCategory || typeof ledger.cashByCategory !== 'object') ledger.cashByCategory = {};

  if (delta === 0) {
    ledger.kasEnd = state.kas;
    return { amount: 0, balanceAfter: state.kas };
  }

  state.kas = Math.round((state.kas || 0) + delta);
  const tx = {
    day: state.day,
    phase: state.phase || 'unknown',
    category,
    amount: delta,
    note: note || category,
    balanceAfter: state.kas
  };
  ledger.cashTransactions.push(tx);
  ledger.cashByCategory[category] = (ledger.cashByCategory[category] || 0) + delta;

  if (category === 'revenue') {
    ledger.revenue = (ledger.revenue || 0) + delta;
  } else if (category === 'tips') {
    ledger.tips = (ledger.tips || 0) + delta;
  } else if (category === 'vip_bonus') {
    ledger.vipBonus = (ledger.vipBonus || 0) + delta;
  } else if (category === 'restock') {
    ledger.restockSpent = (ledger.restockSpent || 0) + Math.max(0, -delta);
  } else if (category === 'illegal') {
    const absAmt = Math.max(0, -delta);
    ledger.illegalSurcharges = (ledger.illegalSurcharges || 0) + absAmt;
    if (absAmt > 0) {
      if (!Array.isArray(ledger.illegalBreakdown)) ledger.illegalBreakdown = [];
      ledger.illegalBreakdown.push({ label: note || 'Biaya Siluman', amount: absAmt });
    }
  } else if (category === 'rent') {
    ledger.rentPaid = (ledger.rentPaid || 0) + Math.max(0, -delta);
  } else if (category === 'interest') {
    ledger.interestPaid = (ledger.interestPaid || 0) + Math.max(0, -delta);
  } else if (category === 'branch_net') {
    ledger.branchNetProfit = (ledger.branchNetProfit || 0) + delta;
  }

  ledger.kasEnd = state.kas;
  return tx;
}

// Formula GDD 6.2: SkorKepuasan = SkorRasa * 0.4 + KecepatanSaji * 0.3 + KenyamananLingkungan * 0.3
export function computeSatisfactionIndex(ledger, state) {
  const furnEff = getFurnitureEffects(state);
  const team = getTeamStats(state);
  const tier = SUPPLIER_TIERS.find((t) => t.id === (state.supplierTier || 'standar')) || SUPPLIER_TIERS[1];
  const sb = SATISFACTION_BALANCE;
  const mod = sb.modifiers;

  let taste = sb.bases.taste + furnEff.tasteBonus + team.qualityBonus + tier.tasteMod;
  if (state.flags.usedCheapIngredients) taste -= mod.cheapIngredientsTastePenalty;
  if (state.dayModifiers.contaminatedToday) taste -= mod.contaminatedTastePenalty;

  let speed =
    sb.bases.speed +
    Math.round((team.speedMult - 1) * mod.teamSpeedScale) +
    Math.round((furnEff.drinkSpeedBonus + furnEff.foodSpeedBonus) * mod.furnitureSpeedScale);
  const totalDemand = ledger.servedCount + ledger.lostCount + ledger.angryCount;
  if (totalDemand > 0) {
    const failRate = (ledger.lostCount + ledger.angryCount) / totalDemand;
    speed -= Math.round(failRate * mod.failRateSpeedPenalty);
  }

  let comfort = sb.bases.comfort + furnEff.comfortBonus + team.serviceBonus;
  if (state.dayModifiers.jukirPenalty) comfort -= mod.jukirComfortPenalty;
  if (state.dayModifiers.ormasBanner) comfort -= mod.ormasBannerComfortPenalty;
  if (state.dayModifiers.halfTablesBlocked) comfort -= mod.halfTablesComfortPenalty;
  if (furnEff.hasAC && getDayConfig(state.day, state).weather === 'hot') comfort += mod.acHotComfortBonus;

  taste = Math.max(sb.clamp.min, Math.min(sb.clamp.max, Math.round(taste)));
  speed = Math.max(sb.clamp.min, Math.min(sb.clamp.max, Math.round(speed)));
  comfort = Math.max(sb.clamp.min, Math.min(sb.clamp.max, Math.round(comfort)));

  ledger.tasteScore = taste;
  ledger.speedScore = speed;
  ledger.comfortScore = comfort;
  ledger.satisfactionScore = Math.round(
    taste * sb.weights.taste + speed * sb.weights.speed + comfort * sb.weights.comfort
  );
  return ledger.satisfactionScore;
}

export function applyEndOfDayClosing(state) {
  const ledger = state.dailyLedger;
  if (!ledger) return;
  const furnEff = getFurnitureEffects(state);
  const team = getTeamStats(state);
  const cb = CLOSING_BALANCE;

  // Recalculate exact OpEx & Payroll at closing time (in case bought furniture or hired staff during prep)
  ledger.opex = DAILY_BASE_OPEX + furnEff.dailyUpkeep;
  ledger.payroll = getDailyPayroll(state);

  // 1. Deduct Routine OpEx + Employee Payroll + Daily Bank Loan Interest (per contract)
  ensureBankLoansMigrated(state);
  const interest = getDailyBankInterest(state);
  recordCashTransaction(state, 'opex', -ledger.opex, 'Biaya Operasional & Listrik Harian');
  recordCashTransaction(state, 'payroll', -ledger.payroll, 'Gaji Harian Karyawan');
  recordCashTransaction(state, 'interest', -interest, 'Bunga Pinjaman Bank Harian');

  // 1b. Multi-Branch Autonomous Daily Earnings (Cabang 2, 3, 4!)
  let branchTotalNet = 0;
  const branchBreakdown = [];
  for (const br of state.branches || []) {
    const def = BRANCH_CATALOG.find((b) => b.id === br.id);
    if (!def) continue;
    const proj = getBranchDailyProjection(state, br);
    branchTotalNet += proj.net;
    branchBreakdown.push({
      name: def.name,
      manager: proj.managerName,
      rev: proj.rev,
      net: proj.net
    });
    if (state.day % cb.rentCycleDays === 0) {
      recordCashTransaction(state, 'rent', -def.weeklyRent, `Sewa Mingguan ${def.name}`);
    }
  }
  ledger.branchBreakdown = branchBreakdown;
  recordCashTransaction(state, 'branch_net', branchTotalNet, 'Laba Bersih Harian Cabang');

  // 2. Hardcore Endless Escalating Weekly Rent on Day 7, 14, 21...
  if (state.mode === 'sandbox' && state.day % cb.rentCycleDays === 0) {
    const rentDue = getEndlessWeeklyRent(state.day);
    recordCashTransaction(state, 'rent', -rentDue, `Sewa Ruko Mingguan Endless (Hari ${state.day})`);
  }

  // 3. Parkir liar illegal fee (GDD Day 2 loss — mitigated by CCTV 24 Jam & Engkong Bond!)
  if (state.dayModifiers.jukirPenalty && ledger.revenue > 0) {
    const bondFx = getBondEffects(state);
    const jukirCut = Math.round(
      ledger.revenue *
        cb.jukirRevenueCutRate *
        (1 - (furnEff.illegalReduction || 0)) *
        (1 - (bondFx.crisisPenaltyReduction || 0))
    );
    const jukirPctLabel = Math.round(cb.jukirRevenueCutRate * 100);
    const jukirLabel =
      furnEff.hasCctv || bondFx.crisisPenaltyReduction > 0
        ? 'Setoran Liar Jukir (Ditekan CCTV/Warga)'
        : `Setoran Liar Jukir (${jukirPctLabel}% Omzet)`;
    recordCashTransaction(state, 'illegal', -jukirCut, jukirLabel);
  }

  // 4. Dead Stock & Waste (reduced by Pruned Menu, Kulkas Freezer, Bang Udin, Happy Hour & FIFO Audit!)
  const hh = BUSINESS_POLICIES.happyHour.find((p) => p.id === (state.policies?.happyHour || 'normal')) || BUSINESS_POLICIES.happyHour[0];
  const wasteMult =
    (state.flags.prunedMenu ? cb.prunedMenuWasteMult : 1.0) *
    (1 - furnEff.wasteReduction) *
    (1 - team.wasteReduction) *
    hh.wasteMult *
    (state.dayModifiers?.fifoAudit ? cb.fifoAuditWasteMult : 1.0);

  let totalWaste = 0;
  const wasteDetails = [];
  for (const ing of INGREDIENTS) {
    const remaining = state.stock[ing.id] || 0;
    if (ing.perishable && remaining > cb.perishableMinStockToSpoil) {
      const spoiled = Math.floor((remaining - cb.perishableSafeBuffer) * ing.spoilRate * wasteMult);
      if (spoiled > 0) {
        const unitCost = getIngredientUnitCost(state, ing.id);
        const lostVal = spoiled * unitCost;
        state.stock[ing.id] = Math.max(0, Math.round((remaining - spoiled) * 100) / 100);
        totalWaste += lostVal;
        wasteDetails.push({ name: ing.name, qty: spoiled, value: lostVal });
      }
    }
  }
  ledger.wasteCost = totalWaste;
  ledger.wasteDetails = wasteDetails;

  // 5. Satisfaction & Social Trust feedback
  const sat = computeSatisfactionIndex(ledger, state);
  const tf = cb.trustFeedback;
  if (sat >= tf.gainMinSatisfaction && ledger.servedCount >= tf.gainMinServed) {
    state.percaya += tf.gainDelta;
  } else if (sat < tf.lossBelowSatisfaction) {
    state.percaya += tf.lossDelta;
  }

  // 6. Daily Employee Stamina Drain / Rest Recovery & Morale Dynamics
  const tb = TEAM_STATS_BALANCE;
  for (const emp of state.employees || []) {
    normalizeEmployeeRecord(emp);
    if (emp.restingToday) {
      emp.currentStamina = Math.min(100, emp.currentStamina + tb.restStaminaRecover);
      emp.morale = Math.min(100, emp.morale + tb.restMoraleRecover);
      emp.restingToday = false;
      continue;
    }
    emp.daysWorked = (emp.daysWorked || 0) + 1;
    const endurance = emp.stats?.stamina ?? tb.dailyStaminaEnduranceRef;
    const enduranceScale = Math.max(
      0.6,
      Math.min(1.35, 1 - (endurance - tb.dailyStaminaEnduranceRef) * tb.dailyStaminaEnduranceSlope)
    );
    const workload = emp.assignedBranch ? 25 : ledger.servedCount || 0;
    const rawDrain = (tb.dailyStaminaBaseDrain + workload * tb.dailyStaminaPerServed) * enduranceScale;
    const drainMitigated = rawDrain * (1 - (team.staminaDrainReduction || 0));
    const drain = Math.round(Math.max(tb.dailyStaminaMinDrain, Math.min(tb.dailyStaminaMaxDrain, drainMitigated)));
    emp.currentStamina = Math.max(0, emp.currentStamina - drain);

    let moraleDelta = 0;
    if (emp.currentStamina < tb.overworkStaminaThreshold) moraleDelta -= tb.overworkMoraleLoss;
    if (!emp.assignedBranch && sat < tb.lowSatThreshold) {
      moraleDelta -= tb.lowSatMoraleLoss;
    } else if (!emp.assignedBranch && sat >= tb.highSatThreshold && emp.currentStamina >= tb.staminaPenaltyBelow) {
      moraleDelta += tb.highSatMoraleGain;
    }
    if (moraleDelta < 0) {
      moraleDelta = Math.round(moraleDelta * (1 - (team.moraleDecayReduction || 0)));
    }
    emp.morale = Math.max(0, Math.min(100, emp.morale + moraleDelta));
  }

  // Decrement active marketing campaigns
  if (state.campaigns.brosur_kampus > 0) state.campaigns.brosur_kampus -= 1;
  if (state.campaigns.endorse_ojol > 0) state.campaigns.endorse_ojol -= 1;

  ledger.kasEnd = state.kas;
  state.dayStartSnapshot = null;
  state.preOpsSnapshot = null;
  state.history.push(JSON.parse(JSON.stringify(ledger)));
  if (state.mode === 'sandbox') {
    state.endlessScore = computeEndlessScore(state).total;
  }
  saveGame(state);
}

export function getCumulativeAnalytics(state) {
  const allDays = [...state.history];
  if (state.dailyLedger && !allDays.some((h) => h.day === state.dailyLedger.day)) {
    allDays.push(state.dailyLedger);
  }
  let totalRev = 0;
  let totalTips = 0;
  let totalVipBonus = 0;
  let totalCogs = 0;
  let totalOpex = 0;
  let totalPayroll = 0;
  let totalRent = 0;
  let totalInterest = 0;
  let totalBranchNet = 0;
  let totalIllegal = 0;
  let totalWaste = 0;
  let totalServed = 0;
  const dailyMargins = [];

  for (const d of allDays) {
    const dayMenuRev = d.revenue || 0;
    const dayTips = d.tips || 0;
    const dayVipBonus = d.vipBonus || 0;
    totalRev += dayMenuRev;
    totalTips += dayTips;
    totalVipBonus += dayVipBonus;
    totalCogs += d.cogs || 0;
    totalOpex += d.opex || 0;
    totalPayroll += d.payroll || 0;
    totalRent += d.rentPaid || 0;
    totalInterest += d.interestPaid || 0;
    totalBranchNet += d.branchNetProfit || 0;
    totalIllegal += d.illegalSurcharges || 0;
    totalWaste += d.wasteCost || 0;
    totalServed += d.servedCount || 0;
    const marginPct = dayMenuRev > 0 ? ((dayMenuRev - (d.cogs || 0)) / dayMenuRev) * 100 : 0;
    dailyMargins.push({ day: d.day, marginPct: Math.round(marginPct), revenue: dayMenuRev });
  }

  const avgHppRatio = totalRev > 0 ? Math.round((totalCogs / totalRev) * 100) : ANALYTICS_BALANCE.defaultAvgHppRatio;
  const avgGrossMargin = totalRev > 0 ? Math.round(((totalRev - totalCogs) / totalRev) * 100) : ANALYTICS_BALANCE.defaultAvgGrossMargin;
  const cashTarget = getCashGaugeTarget(state.mode);
  const solvencyRatio = Math.round((state.kas / cashTarget) * 100);
  const netProfit =
    totalRev + totalTips + totalVipBonus + totalBranchNet - totalCogs - totalOpex - totalPayroll - totalRent - totalInterest - totalIllegal;
  const laborCostRatio = totalRev > 0 ? Math.round((totalPayroll / totalRev) * 100) : 0;

  return {
    totalRev,
    totalTips,
    totalVipBonus,
    totalCogs,
    totalOpex,
    totalPayroll,
    totalRent,
    totalInterest,
    totalBranchNet,
    totalIllegal,
    totalWaste,
    totalServed,
    avgHppRatio,
    avgGrossMargin,
    solvencyRatio,
    netProfit,
    laborCostRatio,
    dailyMargins
  };
}

export function isCellOccupied(state, col, row) {
  return (state.placedFurniture || []).some((f) => f.col === col && f.row === row);
}

export function canPlaceFurniture(state, col, row) {
  if (col < 0 || col >= FLOOR_GRID_COLS || row < 0 || row >= FLOOR_GRID_ROWS) return false;
  return !isCellOccupied(state, col, row);
}

export function addJournalEntry(state, title, text) {
  if (!state.journalEntries) state.journalEntries = [];
  if (state.journalEntries.some((e) => e.title === title)) return;
  state.journalEntries.unshift({ day: state.day, title, text });
}

export function adjustBond(state, charId, delta) {
  if (!state.bonds) state.bonds = { pakhok: 3, kaksiti: 3, engkong: 3, bryan: 1, ratna: 2 };
  const cur = state.bonds[charId] ?? 2;
  state.bonds[charId] = Math.max(0, Math.min(5, cur + delta));
}

// Compute real measurable gameplay effects unlocked by Character Bonds (single source of truth in balanceConfig.js)
export function getBondEffects(state) {
  const bp = BOND_PERKS_BALANCE;
  const bonds = state?.bonds || { pakhok: 3, kaksiti: 3, engkong: 3, bryan: 1, ratna: 2 };
  const h = (id, def = 2) => Math.max(0, Math.min(5, Number(bonds[id] ?? def)));

  const pakhokHearts = h('pakhok', 3);
  const kaksitiHearts = h('kaksiti', 3);
  const engkongHearts = h('engkong', 3);
  const ratnaHearts = h('ratna', 2);
  const bryanHearts = h('bryan', 1);

  const pakhokOn = pakhokHearts >= bp.pakhok.threshold;
  const kaksitiOn = kaksitiHearts >= bp.kaksiti.threshold && !state?.flags?.kaksitiLeft;
  const engkongOn = engkongHearts >= bp.engkong.threshold;
  const ratnaOn = ratnaHearts >= bp.ratna.threshold;
  const bryanOn = bryanHearts >= bp.bryan.threshold;

  const perks = {
    pakhok: {
      id: 'pakhok',
      hearts: pakhokHearts,
      threshold: bp.pakhok.threshold,
      unlocked: pakhokOn,
      title: bp.pakhok.title,
      effectSummary: `Diskon harga beli bahan mentah -${Math.round(bp.pakhok.ingredientCostDiscount * 100)}% (HPP & restok lebih hemat)`,
      bonusDialog: bp.pakhok.bonusDialog
    },
    kaksiti: {
      id: 'kaksiti',
      hearts: kaksitiHearts,
      threshold: bp.kaksiti.threshold,
      unlocked: kaksitiOn,
      blockedNote: state?.flags?.kaksitiLeft ? 'Nonaktif (Kak Siti pindah ke kafe Bryan)' : '',
      title: bp.kaksiti.title,
      effectSummary: `Tahan penurunan moral tim -${Math.round(bp.kaksiti.moraleDecayReduction * 100)}% & kecepatan seduh tim +${Math.round(bp.kaksiti.teamSpeedBonus * 100)}%`,
      bonusDialog: bp.kaksiti.bonusDialog
    },
    engkong: {
      id: 'engkong',
      hearts: engkongHearts,
      threshold: bp.engkong.threshold,
      unlocked: engkongOn,
      title: bp.engkong.title,
      effectSummary: `Pangkas denda/biaya siluman krisis -${Math.round(bp.engkong.crisisPenaltyReduction * 100)}% & tips pelanggan +${Math.round(bp.engkong.engkongTipBonus * 100)}% (Engkong) / +${Math.round(bp.engkong.generalTipBonus * 100)}%`,
      bonusDialog: bp.engkong.bonusDialog
    },
    ratna: {
      id: 'ratna',
      hearts: ratnaHearts,
      threshold: bp.ratna.threshold,
      unlocked: ratnaOn,
      title: bp.ratna.title,
      effectSummary: `Diskon bunga pinjaman baru -${Math.round(bp.ratna.loanInterestDiscount * 100)}% & ekstra plafon kredit +${formatRp(bp.ratna.loanCreditLimitBonus)}`,
      bonusDialog: bp.ratna.bonusDialog
    },
    bryan: {
      id: 'bryan',
      hearts: bryanHearts,
      threshold: bp.bryan.threshold,
      unlocked: bryanOn,
      title: bp.bryan.title,
      effectSummary: `Cross-traffic pelanggan +${Math.round(bp.bryan.rivalCrossTrafficBonus * 100)}% & buka Intel Peluang Harga di Pasar Bahan`,
      bonusDialog: bp.bryan.bonusDialog
    }
  };

  const unlockedCount = Object.values(perks).filter((p) => p.unlocked).length;

  return {
    perks,
    unlockedCount,
    ingredientCostDiscount: pakhokOn ? bp.pakhok.ingredientCostDiscount : 0,
    moraleDecayReduction: kaksitiOn ? bp.kaksiti.moraleDecayReduction : 0,
    teamSpeedBonus: kaksitiOn ? bp.kaksiti.teamSpeedBonus : 0,
    crisisPenaltyReduction: engkongOn ? bp.engkong.crisisPenaltyReduction : 0,
    engkongTipBonus: engkongOn ? bp.engkong.engkongTipBonus : 0,
    generalTipBonus: engkongOn ? bp.engkong.generalTipBonus : 0,
    loanInterestDiscount: ratnaOn ? bp.ratna.loanInterestDiscount : 0,
    loanCreditLimitBonus: ratnaOn ? bp.ratna.loanCreditLimitBonus : 0,
    rivalCrossTrafficBonus: bryanOn ? bp.bryan.rivalCrossTrafficBonus : 0,
    hasMarketIntel: bryanOn && bp.bryan.unlocksMarketIntel
  };
}

// Competitor Price Benchmarking vs Rival Bryan Cafe (Big Ambitions Market Intel!)
export function getCompetitorBenchmarks(state) {
  const b = COMPETITOR_BALANCE.bryan;
  const bryanShift = 1 + Math.sin(state.day * b.sinFreq) * b.sinAmp;
  return MENUS.filter((m) => state.enabledMenus[m.id]).map((m) => {
    const myPrice = state.menuPrices[m.id] || m.basePrice;
    // Bryan's modern cafe charges premium for trendy branding, except Day 1 promo discount
    const baseBryan = Math.round((m.basePrice * b.premiumMult * bryanShift) / b.roundStep) * b.roundStep;
    const bryanPrice = state.day === 1 && state.dayModifiers?.bryanBannerPenalty
      ? Math.round((baseBryan * b.day1BannerDiscountMult) / b.roundStep) * b.roundStep
      : baseBryan;
    const diffPct = Math.round(((myPrice - bryanPrice) / Math.max(1, bryanPrice)) * 100);
    const margin = Math.round(calculateMenuMargin(state, m.id, false));
    return {
      id: m.id,
      name: m.name,
      icon: m.icon,
      myPrice,
      bryanPrice,
      diffPct,
      margin
    };
  });
}

export function createPhaseSnapshot(state) {
  if (!state) return null;
  const { dayStartSnapshot: _d, preOpsSnapshot: _p, ...rest } = state;
  return JSON.parse(JSON.stringify(rest));
}

export function restorePhaseSnapshot(state, snapshot, { keepDayStart = false, keepPreOps = false } = {}) {
  if (!snapshot) return state;
  const restored = JSON.parse(JSON.stringify(snapshot));
  restored.schemaVersion = SAVE_SCHEMA_VERSION;
  restored.dayStartSnapshot = keepDayStart ? JSON.parse(JSON.stringify(snapshot)) : null;
  restored.preOpsSnapshot = keepPreOps ? JSON.parse(JSON.stringify(snapshot)) : null;
  return migrateSaveState(restored);
}

export function prepareStateForSave(state) {
  if (!state) return state;
  if (state.pendingDay7Duel) {
    return {
      ...createPhaseSnapshot(state),
      phase: 'story',
      pendingDay7Duel: true,
      dayStartSnapshot: null,
      preOpsSnapshot: null
    };
  }
  if (state.phase === 'ops' && state.preOpsSnapshot) {
    return {
      ...restorePhaseSnapshot(state, state.preOpsSnapshot, { keepPreOps: true }),
      phase: 'ops'
    };
  }
  if ((state.phase === 'story' || state.phase === 'minigame') && state.dayStartSnapshot) {
    return {
      ...restorePhaseSnapshot(state, state.dayStartSnapshot, { keepDayStart: true }),
      phase: state.phase
    };
  }
  return {
    ...state,
    schemaVersion: SAVE_SCHEMA_VERSION
  };
}

export function saveGame(state) {
  try {
    const payload = {
      ...state,
      schemaVersion: SAVE_SCHEMA_VERSION
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function generateDailyBaConsultation(state) {
  const furnEff = getFurnitureEffects(state);
  const team = getTeamStats(state);
  const cum = getCumulativeAnalytics(state);
  const seats = furnEff.totalSeats;
  const lastDay = state.history?.[state.history.length - 1];

  if (lastDay && lastDay.angryCount >= 4 && seats <= 6) {
    return {
      id: `bottleneck_d${state.day}`,
      badge: 'MASALAH KURSI',
      title: 'Antrean Membludak & Tamu Batal Duduk',
      symptom: `Kemarin ${lastDay.angryCount} tamu pulang kecewa, padahal kursi baru ada ${seats}.`,
      metrics: [
        { label: 'Kapasitas Kursi', val: `${seats} kursi`, pct: Math.min(100, Math.round((seats / 14) * 100)), col: '#e85d5d' },
        { label: 'Kecepatan Tim', val: `${Math.round(team.speedMult * 100)}%`, pct: Math.min(100, Math.round(team.speedMult * 55)), col: '#ffd166' }
      ],
      options: [
        {
          id: 'pivot_takeout',
          title: '🛵 Fokus Pesan Antar & Bungkus',
          chips: [
            { text: 'Tamu +16%', tone: 'pos' },
            { text: 'Data +1', tone: 'info' },
            { text: 'Butuh Banyak Cup', tone: 'warn' }
          ],
          pro: 'Beban kursi turun, pesanan bungkus naik +16% hari ini (Data +1).',
          con: 'Butuh stok Cup & Sedotan lebih banyak.',
          apply: (s) => {
            if (!s.policies) s.policies = {};
            s.policies.channelFocus = 'takeout';
            s.data += 1;
          }
        },
        {
          id: 'fast_turnover',
          title: '⚡ Pakai Layanan Seduh Kilat',
          chips: [
            { text: 'Seduh +18%', tone: 'pos' },
            { text: 'Data +1', tone: 'info' },
            { text: 'Modal Rp0', tone: 'pos' }
          ],
          pro: 'Kecepatan seduh & saji +18% tanpa keluar modal (Data +1).',
          con: 'Ritme kerja dapur lebih cepat.',
          apply: (s) => {
            s.dayModifiers.fastTurnoverBoost = true;
            s.data += 1;
          }
        }
      ]
    };
  }

  if (lastDay && lastDay.wasteCost >= 35000) {
    return {
      id: `waste_d${state.day}`,
      badge: 'MASALAH BAHAN BASI',
      title: 'Kerugian Bahan Basi Kemarin Tinggi',
      symptom: `Tutup buku kemarin mencatat bahan basi sebesar ${formatRp(lastDay.wasteCost)}.`,
      metrics: [
        { label: 'Kerugian Bahan Basi', val: formatRp(lastDay.wasteCost), pct: Math.min(100, Math.round((lastDay.wasteCost / 100000) * 100)), col: '#e85d5d' },
        { label: 'Proteksi Freezer & Tim', val: `${Math.round(furnEff.wasteReduction * 100)}%`, pct: Math.round(furnEff.wasteReduction * 100), col: '#45d19e' }
      ],
      options: [
        {
          id: 'enable_happy_hour',
          title: '🌅 Aktifkan Happy Hour Sore',
          chips: [
            { text: 'Bahan Basi -45%', tone: 'pos' },
            { text: 'Data +1', tone: 'info' },
            { text: 'Diskon Sore -15%', tone: 'warn' }
          ],
          pro: 'Habiskan stok sebelum tutup, bahan basi turun -45% & Data +1.',
          con: 'Untung per gelas jam 15:00+ sedikit lebih tipis.',
          apply: (s) => {
            if (!s.policies) s.policies = {};
            s.policies.happyHour = 'cuci_gudang';
            s.data += 1;
          }
        },
        {
          id: 'tight_fifo',
          title: '📋 Pakai Aturan Stok FIFO',
          chips: [
            { text: 'Bahan Basi -28%', tone: 'pos' },
            { text: 'Data +1', tone: 'info' },
            { text: 'Percaya +1', tone: 'pos' }
          ],
          pro: 'Tekan bahan basi -28% tanpa turunkan harga jual (Data +1, Percaya +1).',
          con: 'Dapur butuh pengecekan bahan lebih rapi.',
          apply: (s) => {
            s.dayModifiers.fifoAudit = true;
            s.data += 1;
            s.percaya += 1;
          }
        }
      ]
    };
  }

  return {
    id: `growth_d${state.day}`,
    badge: 'ARAH HARI INI',
    title: 'Kejar Rasa Premium atau Pesanan Cepat?',
    symptom: `Margin Kotor ${cum.avgGrossMargin}%, Saldo Kas ${formatRp(state.kas)}.`,
    metrics: [
      { label: 'Margin Kotor', val: `${cum.avgGrossMargin}%`, pct: Math.min(100, cum.avgGrossMargin), col: '#45d19e' },
      { label: 'Solvabilitas Kas', val: `${cum.solvencyRatio}%`, pct: Math.min(100, cum.solvencyRatio), col: '#ffd166' }
    ],
    options: [
      {
        id: 'value_premium',
        title: '✨ Fokus Racikan Premium',
        chips: [
          { text: 'Rasa +10', tone: 'pos' },
          { text: 'Tips +16%', tone: 'pos' },
          { text: 'Percaya +1', tone: 'pos' },
          { text: 'Data +1', tone: 'info' },
          { text: 'Modal +10%', tone: 'warn' }
        ],
        pro: 'Rasa +10, Tips +16%, Percaya +1, Data +1.',
        con: 'Modal bahan per porsi naik +10%.',
        apply: (s) => {
          if (!s.policies) s.policies = {};
          s.policies.portionSop = 'signature';
          s.percaya += 1;
          s.data += 1;
        }
      },
      {
        id: 'cost_leadership',
        title: '🛵 Fokus Pesanan Bungkus Cepat',
        chips: [
          { text: 'Tamu +16%', tone: 'pos' },
          { text: 'Data +1', tone: 'info' },
          { text: 'Butuh Banyak Cup', tone: 'warn' }
        ],
        pro: 'Tamu naik +16% dan layanan lebih cepat (Data +1).',
        con: 'Butuh stok cup & bahan lebih banyak.',
        apply: (s) => {
          if (!s.policies) s.policies = {};
          s.policies.channelFocus = 'takeout';
          s.data += 1;
        }
      }
    ]
  };
}

export function migrateSaveState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const mode = raw.mode === 'sandbox' ? 'sandbox' : 'story';
  const base = createInitialState(mode);
  const rawSchema = Number(raw.schemaVersion) || 0;
  const migratedDay = Math.max(1, Math.round(Number(raw.day) || 1));
  const migratedHistory = Array.isArray(raw.history) ? raw.history : [];
  const legacyHasProgress = rawSchema < 8 && (migratedDay > 1 || migratedHistory.length > 0);
  const rawProgress = raw.tutorialProgress && typeof raw.tutorialProgress === 'object' ? raw.tutorialProgress : {};
  const migratedProgress = { ...DEFAULT_TUTORIAL_PROGRESS };
  for (const key of Object.keys(DEFAULT_TUTORIAL_PROGRESS)) {
    if (typeof rawProgress[key] === 'boolean') {
      migratedProgress[key] = rawProgress[key];
    } else if (key === 'dashboard' && typeof raw.dashboardTutorialDone === 'boolean') {
      migratedProgress[key] = raw.dashboardTutorialDone;
    } else {
      migratedProgress[key] = legacyHasProgress;
    }
  }
  for (const [k, v] of Object.entries(rawProgress)) {
    if (!(k in migratedProgress) && typeof v === 'boolean') {
      migratedProgress[k] = v;
    }
  }
  const tutorialDone = migratedProgress.dashboard;
  const migratedAutoDisabled =
    typeof raw.tutorialAutoDisabled === 'boolean' ? raw.tutorialAutoDisabled : false;

  const st = {
    ...base,
    ...raw,
    schemaVersion: SAVE_SCHEMA_VERSION,
    mode,
    day: migratedDay,
    kas: Number.isFinite(Number(raw.kas)) ? Math.round(Number(raw.kas)) : base.kas,
    percaya: Number.isFinite(Number(raw.percaya)) ? Number(raw.percaya) : base.percaya,
    data: Number.isFinite(Number(raw.data)) ? Number(raw.data) : base.data,
    stock: { ...base.stock, ...(raw.stock || {}) },
    menuPrices: { ...base.menuPrices, ...(raw.menuPrices || {}) },
    enabledMenus: { ...base.enabledMenus, ...(raw.enabledMenus || {}) },
    placedFurniture: Array.isArray(raw.placedFurniture) ? raw.placedFurniture : base.placedFurniture,
    furnitureInventory: raw.furnitureInventory && typeof raw.furnitureInventory === 'object' ? { ...raw.furnitureInventory } : { ...base.furnitureInventory },
    installedUpgrades: raw.installedUpgrades && typeof raw.installedUpgrades === 'object' ? { ...raw.installedUpgrades } : {},
    employees: Array.isArray(raw.employees) ? raw.employees : base.employees,
    branches: Array.isArray(raw.branches) ? raw.branches : [],
    bankLoans: Array.isArray(raw.bankLoans) ? raw.bankLoans : null,
    policies: { ...base.policies, ...(raw.policies || {}) },
    campaigns: { ...base.campaigns, ...(raw.campaigns || {}) },
    marketPrices: { ...base.marketPrices, ...(raw.marketPrices || {}) },
    marketPrevPrices: { ...base.marketPrevPrices, ...(raw.marketPrevPrices || {}) },
    marketHistory: { ...base.marketHistory, ...(raw.marketHistory || {}) },
    flags: { ...base.flags, ...(raw.flags || {}) },
    bonds: { ...base.bonds, ...(raw.bonds || {}) },
    journalEntries: Array.isArray(raw.journalEntries) ? raw.journalEntries : base.journalEntries,
    minigameResults: raw.minigameResults && typeof raw.minigameResults === 'object' ? { ...raw.minigameResults } : {},
    dayModifiers: raw.dayModifiers && typeof raw.dayModifiers === 'object' ? { ...raw.dayModifiers } : {},
    baCaseChoice: raw.baCaseChoice ?? null,
    baTaskChoice: raw.baTaskChoice ?? null,
    hrTrainCountToday: Math.max(0, Math.round(Number(raw.hrTrainCountToday) || 0)),
    hrTrainedIdsToday: Array.isArray(raw.hrTrainedIdsToday) ? [...raw.hrTrainedIdsToday] : [],
    visitedVips: Array.isArray(raw.visitedVips) ? [...raw.visitedVips] : [],
    pendingDay7Duel: Boolean(raw.pendingDay7Duel),
    pendingEndlessMgId: raw.pendingEndlessMgId || null,
    dashboardTutorialDone: tutorialDone,
    tutorialProgress: migratedProgress,
    tutorialAutoDisabled: migratedAutoDisabled,
    dayStartSnapshot: raw.dayStartSnapshot && typeof raw.dayStartSnapshot === 'object' ? raw.dayStartSnapshot : null,
    preOpsSnapshot: raw.preOpsSnapshot && typeof raw.preOpsSnapshot === 'object' ? raw.preOpsSnapshot : null,
    history: migratedHistory,
    endlessScore: Number(raw.endlessScore) || 0,
    endlessMinigamesWon: Number(raw.endlessMinigamesWon) || 0,
    endlessMinigamesPlayed: Number(raw.endlessMinigamesPlayed) || 0,
    endlessDaysSinceMg: Number(raw.endlessDaysSinceMg) || 0,
    lastEndlessMgId: raw.lastEndlessMgId ?? null
  };

  if (st.dailyLedger && typeof st.dailyLedger === 'object') {
    st.dailyLedger = {
      vipBonus: 0,
      cashTransactions: [],
      cashByCategory: {},
      ...st.dailyLedger
    };
  }

  ensureBankLoansMigrated(st);

  // Migrate saved employees to v4 schema (roleType, currentStamina, morale, restingToday)
  if (Array.isArray(st.employees)) {
    st.employees = st.employees.map((e) => normalizeEmployeeRecord({ ...e }));
  }

  // Auto-migrate any legacy kitchen/wall equipment off the seating floor into installedUpgrades!
  const autoIds = new Set(FURNITURE_CATALOG.filter((f) => f.placement === 'auto').map((f) => f.id));
  if (Array.isArray(st.placedFurniture)) {
    st.placedFurniture = st.placedFurniture.filter((p) => {
      if (autoIds.has(p.itemId)) {
        st.installedUpgrades[p.itemId] = (st.installedUpgrades[p.itemId] || 0) + 1;
        return false;
      }
      return true;
    });
  }
  if (st.furnitureInventory) {
    for (const id of Object.keys(st.furnitureInventory)) {
      if (autoIds.has(id) && st.furnitureInventory[id] > 0) {
        st.installedUpgrades[id] = (st.installedUpgrades[id] || 0) + st.furnitureInventory[id];
        delete st.furnitureInventory[id];
      }
    }
  }

  return st;
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return migrateSaveState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}
