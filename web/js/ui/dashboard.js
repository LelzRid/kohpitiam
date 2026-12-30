// KOHPITIAM — Visual-First Steam-Grade Business Analyst Tablet (TAB) & Nightly Visual Scorecard

import { CLOSING_BALANCE, WHATIF_BALANCE, getCashGaugeTarget } from '../config/balanceConfig.js';
import {
  BANK_TARGET_KAS,
  BRANCH_CATALOG,
  DAILY_BASE_OPEX,
  EMPLOYEE_ROSTER_POOL,
  INGREDIENTS,
  MENUS,
  PERSONAS
} from '../data/gameData.js';
import {
  calculateBreakEvenAnalysis,
  calculateMenuHPP,
  calculateStockForecast,
  formatRp,
  getBranchDailyProjection,
  getCompetitorBenchmarks,
  getCumulativeAnalytics,
  getFurnitureEffects,
  getIngredientUnitCost,
  getTeamStats,
  isTutorialDone,
  setTutorialDone
} from '../engine/state.js';
import { getTutorialSteps } from '../data/tutorialScripts.js';
import { getIngredientIconUrl, getMenuIconUrl } from '../render/pixelArtAtlas.js';
import { sfx } from '../engine/audio.js';
import { renderBaTerm } from './baGlossary.js';
import { closeActiveSpotlight, startSpotlightTutorial } from './tutorialSpotlight.js';

const CHART_FONT_SANS = '"Space Grotesk", "Segoe UI", system-ui, sans-serif';
const CHART_FONT_MONO = '"JetBrains Mono", "Cascadia Mono", Consolas, monospace';

export function setupHiDpiCanvas(canvas, logicalW, logicalH) {
  if (!canvas) return null;
  const dpr = typeof window !== 'undefined' ? Math.min(Math.max(window.devicePixelRatio || 1, 1), 2) : 1;
  const rect = typeof canvas.getBoundingClientRect === 'function' ? canvas.getBoundingClientRect() : null;
  const cssW = Math.round(canvas.clientWidth || rect?.width || 0);
  const cssH = Math.round(canvas.clientHeight || rect?.height || 0);
  const w = cssW > 0 ? cssW : Math.round(logicalW || canvas.width || 300);
  const h = cssH > 0 ? cssH : Math.round(logicalH || canvas.height || 180);
  const targetW = Math.round(w * dpr);
  const targetH = Math.round(h * dpr);
  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (typeof ctx.setTransform === 'function') {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    } else if (typeof ctx.scale === 'function') {
      ctx.scale(dpr, dpr);
    }
  }
  return { ctx, W: w, H: h, dpr };
}

function wrapChartLabelByWidth(ctx, label, maxWidthPx, maxLines = 2, fallbackChars = 11) {
  const raw = String(label || '').trim();
  if (!raw) return [''];
  if (!ctx || typeof ctx.measureText !== 'function' || !maxWidthPx || maxWidthPx <= 20) {
    return wrapChartLabel(raw, fallbackChars, maxLines);
  }
  if (ctx.measureText(raw).width <= maxWidthPx) return [raw];
  const tokens = raw.split(/\s+/).filter(Boolean);
  if (tokens.length === 1 && raw.includes('/')) {
    const slashParts = raw.split('/').filter(Boolean);
    if (slashParts.length === 2) return [`${slashParts[0]}/`, slashParts[1]];
  }
  const lines = [];
  let cur = '';
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    const candidate = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidthPx || !cur) {
      cur = candidate;
    } else if (lines.length < maxLines - 1) {
      lines.push(cur);
      cur = word;
    } else {
      if (ctx.measureText(candidate).width <= maxWidthPx + 6) {
        cur = candidate;
      }
      break;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

export function wrapChartLabel(label, maxCharsPerLine = 11, maxLines = 2) {
  const raw = String(label || '').trim();
  if (!raw) return [''];
  if (raw.length <= maxCharsPerLine) return [raw];
  const tokens = raw.split(/\s+/).filter(Boolean);
  if (tokens.length === 1 && raw.includes('/')) {
    const slashParts = raw.split('/').filter(Boolean);
    if (slashParts.length === 2) return [`${slashParts[0]}/`, slashParts[1]];
  }
  const lines = [];
  let cur = '';
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    const candidate = cur ? `${cur} ${word}` : word;
    if (candidate.length <= maxCharsPerLine || !cur) {
      cur = candidate;
    } else if (lines.length < maxLines - 1) {
      lines.push(cur);
      cur = word;
    } else {
      // On the last allowed line, only append whole words that fit cleanly without crowding neighbor bars
      if (candidate.length <= maxCharsPerLine + 2) {
        cur = candidate;
      }
      break;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

function shortRp(num) {
  const n = Math.round(Number(num) || 0);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 1000000) return `${sign}Rp${(abs / 1000000).toFixed(2).replace('.', ',')} Juta`;
  if (abs >= 1000) return `${sign}Rp${Math.round(abs / 1000)} Ribu`;
  return `${sign}Rp${abs}`;
}

function compactRpVal(num) {
  const n = Math.round(Number(num) || 0);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 1000000) {
    const v = abs / 1000000;
    return `${sign}${v.toFixed(abs % 1000000 === 0 ? 0 : 1).replace('.', ',')}jt`;
  }
  if (abs >= 1000) return `${sign}${Math.round(abs / 1000)}rb`;
  return `${sign}${abs}`;
}

// Reconciled Cash Waterfall builder: sum of all component bars ALWAYS equals (state.kas - ledger.kasStart)
export function buildCashWaterfallSteps(state, ledger) {
  if (!ledger) return [];
  const totalDelta = Math.round((state.kas || 0) - (ledger.kasStart ?? state.kas ?? 0));
  const cbc = ledger.cashByCategory;
  const hasUnifiedLedger = Boolean(
    cbc && typeof cbc === 'object' && Array.isArray(ledger.cashTransactions)
  );

  const steps = [];
  const pushStep = (label, val, forcedType = null) => {
    const v = Math.round(Number(val) || 0);
    if (v === 0) return;
    const type = forcedType || (v > 0 ? 'pos' : 'neg');
    steps.push({ label, val: v, type });
  };

  if (hasUnifiedLedger) {
    const knownKeys = new Set([
      'revenue',
      'tips',
      'vip_bonus',
      'minigame_bonus',
      'branch_net',
      'ba_task',
      'loan',
      'restock',
      'furniture',
      'branch_capex',
      'rd',
      'marketing',
      'hr',
      'payroll',
      'opex',
      'rent',
      'interest',
      'illegal'
    ]);

    const omzet = (cbc.revenue || 0) + (cbc.tips || 0);
    const bonusVip = (cbc.vip_bonus || 0) + (cbc.minigame_bonus || 0);
    const branchNet = cbc.branch_net || 0;
    const baTask = cbc.ba_task || 0;
    const loan = cbc.loan || 0;
    const restock = cbc.restock || 0;
    const furniture = cbc.furniture || 0;
    const branchCapex = cbc.branch_capex || 0;
    const rd = cbc.rd || 0;
    const marketing = cbc.marketing || 0;
    const hr = cbc.hr || 0;
    const payroll = cbc.payroll || 0;
    const opexSewa = (cbc.opex || 0) + (cbc.rent || 0) + (cbc.interest || 0);
    const illegal = cbc.illegal || 0;

    let other = 0;
    for (const [k, v] of Object.entries(cbc)) {
      if (!knownKeys.has(k)) other += Number(v) || 0;
    }

    pushStep('Omzet', omzet, omzet >= 0 ? 'pos' : 'neg');
    pushStep('Bonus/VIP', bonusVip, bonusVip >= 0 ? 'pos' : 'neg');
    pushStep('Laba Cbg', branchNet);
    pushStep('BA Task', baTask);
    pushStep('Pinjaman', loan);
    pushStep('Belanja', restock, restock <= 0 ? 'neg' : 'pos');
    pushStep('Furnitur', furniture);
    pushStep('Buka Cbg', branchCapex, branchCapex <= 0 ? 'neg' : 'pos');
    pushStep('R&D', rd, rd <= 0 ? 'neg' : 'pos');
    pushStep('Marketing', marketing, marketing <= 0 ? 'neg' : 'pos');
    pushStep('HR/Latih', hr, hr <= 0 ? 'neg' : 'pos');
    pushStep('Gaji Staf', payroll, payroll <= 0 ? 'neg' : 'pos');
    pushStep('OpEx/Sewa', opexSewa, opexSewa <= 0 ? 'neg' : 'pos');
    pushStep('Pungli', illegal, 'danger');
    pushStep('Lainnya', other);
  } else {
    pushStep('Omzet', (ledger.revenue || 0) + (ledger.tips || 0), 'pos');
    pushStep('Bonus/VIP', ledger.vipBonus || 0, 'pos');
    pushStep('Laba Cbg', ledger.branchNetProfit || 0);
    pushStep('Belanja', -(ledger.restockSpent || 0), 'neg');
    pushStep('Gaji Staf', -(ledger.payroll || 0), 'neg');
    pushStep('OpEx/Sewa', -((ledger.opex || 0) + (ledger.rentPaid || 0) + (ledger.interestPaid || 0)), 'neg');
    pushStep('Pungli', -(ledger.illegalSurcharges || 0), 'danger');
  }

  const componentSum = steps.reduce((acc, s) => acc + s.val, 0);
  const residual = totalDelta - componentSum;
  if (residual !== 0) {
    pushStep('Lainnya', residual);
  }

  steps.push({ label: 'Selisih Kas', val: totalDelta, type: 'total' });
  return steps;
}

// Engine-connected What-If Simulator reading BRANCH_CATALOG, EMPLOYEE_ROSTER_POOL & PERSONAS elasticity
export function computeWhatIfProjection(state, { priceDeltaPct = 0, addStaff = 0, addBranches = 0, todayServed = 0 } = {}) {
  const bep = calculateBreakEvenAnalysis(state);
  const forecast = calculateStockForecast(state);
  const furnEff = getFurnitureEffects(state);
  const curTeam = getTeamStats(state);
  const wb = WHATIF_BALANCE;

  // 1. Weighted Persona Price Sensitivity
  const pm = wb.personaModifiers;
  const weights = {
    mahasiswa:
      wb.personaBaseWeights.mahasiswa +
      (state.campaigns?.brosur_kampus > 0 ? pm.brosurKampusMahasiswaAdd : 0) +
      (furnEff.trafficBonus > 0 ? pm.trafficBonusMahasiswaAdd : 0),
    pekerja: wb.personaBaseWeights.pekerja,
    ojol: wb.personaBaseWeights.ojol,
    engkong: wb.personaBaseWeights.engkong
  };
  if (state.dayModifiers?.jukirPenalty) {
    weights.ojol *= pm.jukirOjolMult;
    weights.mahasiswa *= pm.jukirMahasiswaMult;
  }
  if (state.campaigns?.endorse_ojol > 0 || furnEff.hasOjolBooth) {
    weights.ojol += pm.ojolPromoOjolAdd;
    weights.pekerja += pm.ojolPromoPekerjaAdd;
  }
  let weightSum = 0;
  let sensSum = 0;
  for (const [pid, w] of Object.entries(weights)) {
    const persona = PERSONAS[pid];
    if (!persona || w <= 0) continue;
    weightSum += w;
    sensSum += w * persona.priceSensitivity;
  }
  const weightedSensitivity = weightSum > 0 ? sensSum / weightSum : 1.0;

  // 2. Real baseline volume & existing branches
  const baseVol =
    state.phase === 'report' && todayServed > 0
      ? todayServed
      : Math.max(todayServed || 0, forecast.expectedCustomers);

  const existingBranchNet = (state.branches || []).reduce(
    (sum, br) => sum + getBranchDailyProjection(state, br).net,
    0
  );
  const baseDailyNet = baseVol * bep.avgContributionMargin + existingBranchNet - bep.fixedDailyCost;

  // 3. Real unhired candidates from EMPLOYEE_ROSTER_POOL
  const hiredIds = new Set((state.employees || []).map((e) => e.id));
  const availableStaff = EMPLOYEE_ROSTER_POOL.filter((e) => !hiredIds.has(e.id));
  const pickedStaff = availableStaff.slice(0, Math.max(0, Math.min(addStaff, availableStaff.length)));
  const addedPayroll = pickedStaff.reduce((sum, e) => sum + (e.dailyWage || 0), 0);
  const staffHireCapex = pickedStaff.reduce((sum, e) => sum + (e.hireFee || 0), 0);

  let staffVolMult = 1.0;
  if (pickedStaff.length > 0) {
    const simStateForTeam = {
      ...state,
      employees: [...(state.employees || []), ...pickedStaff]
    };
    const simTeam = getTeamStats(simStateForTeam);
    const speedRatio = simTeam.speedMult / Math.max(0.1, curTeam.speedMult);
    staffVolMult = Math.max(1, 1 + (speedRatio - 1) * wb.staffSpeedToVolumeScale);
  }

  // 4. Real unopened branches from BRANCH_CATALOG (daily net + pro-rata weeklyRent + openCost CapEx)
  // Simulate menu price adjustment on branch projections too!
  const pFrac = priceDeltaPct / 100;
  const simMenuPrices = { ...(state.menuPrices || {}) };
  if (priceDeltaPct !== 0) {
    for (const m of MENUS) {
      const curP = simMenuPrices[m.id] ?? m.basePrice;
      simMenuPrices[m.id] = Math.max(m.minPrice, Math.min(m.maxPrice, Math.round(curP * (1 + pFrac))));
    }
  }
  const simBranchState = priceDeltaPct !== 0 ? { ...state, menuPrices: simMenuPrices } : state;
  const simExistingBranchNet = (state.branches || []).reduce(
    (sum, br) => sum + getBranchDailyProjection(simBranchState, br).net,
    0
  );

  const openedIds = new Set((state.branches || []).map((b) => b.id));
  const availableBranches = BRANCH_CATALOG.filter((b) => !openedIds.has(b.id));
  const pickedBranches = availableBranches.slice(0, Math.max(0, Math.min(addBranches, availableBranches.length)));

  let addedBranchDailyNet = 0;
  let addedBranchRentProRata = 0;
  let branchOpenCapex = 0;
  for (const br of pickedBranches) {
    addedBranchDailyNet += getBranchDailyProjection(simBranchState, { id: br.id }).net;
    addedBranchRentProRata += Math.round((br.weeklyRent || 0) / CLOSING_BALANCE.rentCycleDays);
    branchOpenCapex += br.openCost || 0;
  }

  // 5. Price elasticity & active-menu unit economics
  const priceDemandMult =
    pFrac >= 0
      ? Math.max(wb.minVolumeMult, 1 - pFrac * weightedSensitivity * wb.priceRiseElasticityScale)
      : Math.min(wb.maxVolumeMult, 1 + -pFrac * weightedSensitivity * wb.priceDiscountElasticityScale);

  const projVol = Math.max(1, Math.round(baseVol * priceDemandMult * staffVolMult));

  const activeMenus = MENUS.filter((m) => state.enabledMenus[m.id]);
  let projAvgPrice = bep.avgPrice;
  let projCM = bep.avgContributionMargin;
  if (pFrac !== 0 && activeMenus.length > 0) {
    let sumPrice = 0;
    let sumCM = 0;
    for (const m of activeMenus) {
      const curP = state.menuPrices[m.id] || m.basePrice;
      const newP = Math.round(curP * (1 + pFrac));
      const hpp = calculateMenuHPP(state, m.id, false);
      sumPrice += newP;
      sumCM += Math.max(1000, newP - hpp);
    }
    projAvgPrice = Math.round(sumPrice / activeMenus.length);
    projCM = Math.round(sumCM / activeMenus.length);
  }

  const projFixed = bep.fixedDailyCost + addedPayroll + addedBranchRentProRata;
  const projBep = Math.ceil(projFixed / Math.max(1000, projCM));
  const projDailyNet = projVol * projCM + simExistingBranchNet + addedBranchDailyNet - projFixed;

  const remDays =
    state.mode === 'story'
      ? Math.max(1, wb.storyHorizonTargetDay - state.day)
      : wb.endlessHorizonDays;
  const totalUpfrontCapex = staffHireCapex + branchOpenCapex;
  const baseEndKas = Math.round(state.kas + baseDailyNet * remDays);
  const projEndKas = Math.round(state.kas - totalUpfrontCapex + projDailyNet * remDays);

  return {
    baseVol,
    projVol,
    baseDailyNet: Math.round(baseDailyNet),
    projDailyNet: Math.round(projDailyNet),
    baseEndKas,
    projEndKas,
    remDays,
    projFixed,
    projBep,
    projAvgPrice,
    projCM,
    weightedSensitivity: Math.round(weightedSensitivity * 100) / 100,
    availableStaffCount: availableStaff.length,
    availableBranchCount: availableBranches.length,
    pickedStaff,
    pickedBranches,
    addedPayroll,
    staffHireCapex,
    addedBranchDailyNet,
    addedBranchRentProRata,
    branchOpenCapex,
    totalUpfrontCapex
  };
}

function buildLiveMetricTooltips(state, cum, bep, ledger, cashTarget, cashGaugePct, netVal) {
  const cashTargetLabel = shortRp(cashTarget).replace(',00 ', ' ');
  const avgHpp = Math.max(0, bep.avgPrice - bep.avgContributionMargin);
  const dailyOpex = DAILY_BASE_OPEX + (bep.furnitureUpkeep || 0);
  const omzetNow = ledger ? (ledger.revenue || 0) + (ledger.tips || 0) : cum.totalRev;
  const satScore = ledger?.satisfactionScore ?? 78;
  const taste = ledger?.tasteScore ?? 75;
  const speed = ledger?.speedScore ?? 75;
  const comfort = ledger?.comfortScore ?? 75;

  return {
    kas: `Uang siap pakai buat bayar target bank.\nHari ini: Kas ${shortRp(state.kas)} dari target ${cashTargetLabel} (${cashGaugePct}%).`,
    bep: `Minimal porsi terjual biar biaya harian ketutup.\nHari ini: Biaya ${shortRp(bep.fixedDailyCost)} ÷ Untung ${shortRp(bep.avgContributionMargin)}/porsi = ${bep.bepUnits} porsi.`,
    margin: `Sisa untung tiap 1 porsi setelah potong bahan.\nHari ini: jual ${shortRp(bep.avgPrice)} - bahan ${shortRp(avgHpp)} = +${shortRp(bep.avgContributionMargin)}/porsi.`,
    laba: `Untung bersih setelah potong bahan, gaji, dan OpEx.\nHari ini: Omzet ${shortRp(omzetNow)} - semua biaya = ${netVal >= 0 ? '+' : ''}${shortRp(netVal)}.`,
    opex: `Biaya rutin harian di luar belanja bahan (listrik, air, gas).\nHari ini: dasar ${shortRp(DAILY_BASE_OPEX)} + listrik alat ${shortRp(bep.furnitureUpkeep || 0)} = ${shortRp(dailyOpex)}.`,
    hpp: `Modal bahan mentah untuk bikin 1 porsi menu.\nHari ini: rata-rata ${shortRp(avgHpp)}/porsi dari harga jual ${shortRp(bep.avgPrice)}.`,
    sat: `Nilai gabungan rasa, kecepatan saji, dan nyaman kedai.\nHari ini: skor ${satScore}/100 (Rasa ${taste}, Cepat ${speed}, Nyaman ${comfort}).`
  };
}

export function renderDashboardModal(root, state, opts = {}) {
  let activeSubTab = 'exec';
  let advancedOpen = state.day > 1;
  let autoTourConsumed = false;

  function render() {
    const cum = getCumulativeAnalytics(state);
    const bep = calculateBreakEvenAnalysis(state);
    const ledger = state.dailyLedger || state.history[state.history.length - 1];
    const cashTarget = getCashGaugeTarget(state.mode);
    const cashGaugePct = Math.max(0, Math.min(100, Math.round((state.kas / cashTarget) * 100)));
    const cashTargetLabel = shortRp(cashTarget).replace(',00 ', ' ');
    const todayServed = ledger ? ledger.servedCount || 0 : 0;
    const bepPct = Math.min(100, Math.round((todayServed / Math.max(1, bep.bepUnits)) * 100));
    const satScore = ledger?.satisfactionScore ?? 78;
    const satEmoji = satScore >= 85 ? '🤩' : satScore >= 70 ? '😊' : satScore >= 50 ? '😐' : '😟';
    const lowCount = INGREDIENTS.filter((i) => (state.stock[i.id] || 0) <= 6).length;
    const dailyOpex = DAILY_BASE_OPEX + (bep.furnitureUpkeep || 0);
    const tips = buildLiveMetricTooltips(state, cum, bep, ledger, cashTarget, cashGaugePct, cum.netProfit);

    const launchSpotlightTour = (auto = false) => {
      const steps = getTutorialSteps('dashboard', {
        prefix: 'dash',
        state,
        bep,
        servedCount: todayServed,
        netVal: cum.netProfit,
        cashTargetLabel
      });
      return startSpotlightTutorial({
        tourKey: 'dashboard',
        state,
        steps,
        scope: root,
        mountRoot: opts.spotlightMountRoot || null,
        autoLaunch: auto,
        allowInsideModalId: 'modal-dashboard',
        onComplete: () => setTutorialDone(state, 'dashboard', true),
        onSkip: () => setTutorialDone(state, 'dashboard', true)
      });
    };

    // Compact telemetry badges (zero prose sentences)
    const badges = [
      {
        cls: cum.avgGrossMargin >= 58 ? 'good' : 'warn',
        text: `${cum.avgGrossMargin >= 58 ? '✅' : '⚠️'} Margin ${cum.avgGrossMargin}%`
      },
      {
        cls: cum.laborCostRatio <= 26 ? 'good' : 'warn',
        text: `👥 Gaji ${cum.laborCostRatio}%`
      },
      {
        cls: 'warn',
        text: `⚡ ${renderBaTerm('opex', 'OpEx', tips.opex)} ${shortRp(dailyOpex)}/hr`
      },
      {
        cls: satScore >= 75 ? 'good' : 'warn',
        text: `${satEmoji} Kepuasan ${satScore}/100`
      },
      {
        cls: cum.totalIllegal > 0 ? 'danger' : 'good',
        text: cum.totalIllegal > 0 ? `🚨 Pungli -${shortRp(cum.totalIllegal)}` : '🛡️ 0 Pungli'
      },
      {
        cls: lowCount > 0 ? 'danger' : 'good',
        text: lowCount > 0 ? `📦 ${lowCount} Bahan Tipis` : '📦 Stok Aman'
      }
    ];

    root.innerHTML = `
      <div class="dash-top-strip">
        <span class="dash-core-heading">3 Angka Inti Kedai Hari ${state.day}</span>
        <button id="btn-dash-replay-tut" type="button" class="btn btn-secondary dash-replay-btn" title="Putar ulang panduan Dashboard">
          ? Panduan
        </button>
      </div>

      <div class="vis-gauge-grid core-3">
        <div class="vis-gauge-card" data-core-metric="laba" data-tut-target="dash-laba" data-tour="dash-laba">
          <canvas id="g-margin" width="184" height="102"></canvas>
          <div class="vis-gauge-readout" style="color:${cum.netProfit >= 0 ? '#5be3b3' : '#ff8585'};">${cum.netProfit >= 0 ? '+' : ''}${shortRp(cum.netProfit)}</div>
          <div class="vis-gauge-title">📊 ${renderBaTerm('margin_kontribusi', 'LABA & MARGIN KOTOR', tips.margin)}</div>
          <div class="vis-gauge-plain">uang masuk dikurangi semua biaya</div>
          <div class="vis-gauge-sub mono">Margin ${cum.avgGrossMargin}% • ${renderBaTerm('hpp_live', 'HPP', tips.hpp)} ${cum.avgHppRatio}%</div>
        </div>
        <div class="vis-gauge-card" data-core-metric="bep" data-tut-target="dash-bep" data-tour="dash-bep">
          <canvas id="g-bep" width="184" height="102"></canvas>
          <div class="vis-gauge-readout" style="color:${bepPct >= 100 ? '#5be3b3' : bepPct >= 60 ? '#ffd166' : '#f4a261'};">${todayServed} / ${bep.bepUnits} porsi</div>
          <div class="vis-gauge-title">⚖️ ${renderBaTerm('bep', 'TITIK IMPAS (BEP)', tips.bep)}</div>
          <div class="vis-gauge-plain">minimal porsi biar modal balik</div>
          <div class="vis-gauge-sub mono">${bepPct >= 100 ? 'Sudah Lampaui BEP' : `${bepPct}% menuju impas`}</div>
        </div>
        <div class="vis-gauge-card" data-core-metric="kas" data-tut-target="dash-kas" data-tour="dash-kas">
          <canvas id="g-kas" width="184" height="102"></canvas>
          <div class="vis-gauge-readout" style="color:${cashGaugePct >= 100 ? '#5be3b3' : '#ffd166'};">${shortRp(state.kas)}</div>
          <div class="vis-gauge-title">${state.mode === 'sandbox' ? `🏦 ${renderBaTerm('solvabilitas', 'SALDO KAS USAHA', tips.kas)}` : `🏦 ${renderBaTerm('solvabilitas', 'SALDO KAS (SOLVABILITAS)', tips.kas)}`}</div>
          <div class="vis-gauge-plain">uang tunai siap dipakai besok</div>
          <div class="vis-gauge-sub mono">${state.mode === 'story' ? `Target ${cashTargetLabel}` : `Target ${cashTargetLabel} • ${1 + (state.branches?.length || 0)} Cabang`}</div>
        </div>
      </div>

      <details id="dash-advanced-wrap" class="dash-advanced-wrap" ${advancedOpen ? 'open' : ''}>
        <summary id="dash-advanced-summary" class="dash-advanced-summary" data-tour="dash-advanced">
          <span>📈 Analisis Lengkap (Grafik, Kepuasan, Rival &amp; Gudang)</span>
          <span class="pixel-badge">${advancedOpen ? 'TERBUKA' : 'KLIK BUKA'}</span>
        </summary>
        <div class="dash-advanced-body">
          <div class="vis-chip-bar">
            ${badges.map((b) => `<span class="vis-chip ${b.cls}">${b.text}</span>`).join('')}
          </div>

          <div class="ba-tablet-tabs">
            <button class="ba-tab-btn ${activeSubTab === 'exec' ? 'active' : ''}" data-btab="exec">📈 Grafik Utama</button>
            <button class="ba-tab-btn ${activeSubTab === 'whatif' ? 'active' : ''}" data-btab="whatif">⚔️ Rival & Simulasi</button>
            <button class="ba-tab-btn ${activeSubTab === 'pnl' ? 'active' : ''}" data-btab="pnl">💰 Laba Rugi & Menu</button>
            <button class="ba-tab-btn ${activeSubTab === 'supply' ? 'active' : ''}" data-btab="supply">📦 Gudang & Pasar</button>
          </div>

          <div id="ba-tab-body"></div>
        </div>
      </details>
    `;

    // Draw 3 core HiDPI speedometer arc gauges
    drawArcGauge(
      root.querySelector('#g-kas'),
      cashGaugePct,
      `${cashGaugePct}%`,
      cashGaugePct >= 100 ? '#45d19e' : '#ffd166'
    );
    drawArcGauge(
      root.querySelector('#g-bep'),
      bepPct,
      bepPct >= 100 ? 'BEP' : `${bepPct}%`,
      bepPct >= 100 ? '#45d19e' : bepPct >= 60 ? '#ffd166' : '#f4a261'
    );
    drawArcGauge(
      root.querySelector('#g-margin'),
      cum.avgGrossMargin,
      `${cum.avgGrossMargin}%`,
      cum.avgGrossMargin >= 60 ? '#45d19e' : cum.avgGrossMargin >= 45 ? '#ffd166' : '#e85d5d'
    );

    const body = root.querySelector('#ba-tab-body');

    const drawActiveSubTabCharts = () => {
      if (!body) return;
      if (activeSubTab === 'exec') {
        drawSmoothAreaChart(body.querySelector('#dash-area-chart'), cum.dailyMargins);
        drawCostDonutChart(body.querySelector('#dash-donut-chart'), cum);
      } else if (activeSubTab === 'pnl') {
        drawWaterfallChart(body.querySelector('#dash-waterfall'), [
          { label: 'Omzet', val: cum.totalRev, type: 'pos' },
          ...((cum.totalTips || 0) + (cum.totalVipBonus || 0) > 0
            ? [{ label: 'Tips/VIP', val: (cum.totalTips || 0) + (cum.totalVipBonus || 0), type: 'pos' }]
            : []),
          ...(cum.totalBranchNet > 0 ? [{ label: 'Cabang', val: cum.totalBranchNet, type: 'pos' }] : []),
          { label: 'Modal Bahan', val: -cum.totalCogs, type: 'neg' },
          { label: 'Gaji Staf', val: -cum.totalPayroll, type: 'neg' },
          { label: 'Operasional', val: -(cum.totalOpex + cum.totalRent + cum.totalInterest), type: 'neg' },
          ...(cum.totalIllegal > 0 ? [{ label: 'Pungli', val: -cum.totalIllegal, type: 'danger' }] : []),
          { label: 'Laba Bersih', val: cum.netProfit, type: 'total' }
        ]);
        drawMenuBcgMatrix(body.querySelector('#dash-bcg-matrix'), ledger);
      } else if (activeSubTab === 'supply') {
        body.querySelectorAll('.tank-spark').forEach((cv) => {
          const ingId = cv.dataset.ing;
          const ing = INGREDIENTS.find((i) => i.id === ingId);
          const hist = state.marketHistory?.[ingId] || [ing?.baseUnitPrice || 2000];
          drawMiniSparkline(cv, hist, ing?.baseUnitPrice || 2000);
        });
      }
    };

    if (activeSubTab === 'exec') {
      body.innerHTML = `
        <div class="report-grid">
          <div class="panel-card vis-panel">
            <h3>📈 Tren Omzet & Margin <span class="pixel-badge">HARIAN</span></h3>
            <canvas id="dash-area-chart" class="chart-canvas" width="540" height="235"></canvas>
          </div>
          <div class="panel-card vis-panel">
            <h3>🍩 Porsi Biaya & Laba <span class="pixel-badge gold">MIX</span></h3>
            <canvas id="dash-donut-chart" class="chart-canvas" width="380" height="235"></canvas>
          </div>
        </div>
      `;
      drawActiveSubTabCharts();
    } else if (activeSubTab === 'whatif') {
      const bench = getCompetitorBenchmarks(state);
      const maxPrice = Math.max(...bench.map((b) => Math.max(b.myPrice, b.bryanPrice)), 30000);
      const baseSim = computeWhatIfProjection(state, { todayServed });
      const maxAddStaff = Math.min(3, baseSim.availableStaffCount);
      const maxAddBranches = baseSim.availableBranchCount;

      body.innerHTML = `
        <div class="report-grid">
          <div class="panel-card vis-panel">
            <h3>⚔️ Duel Harga <span class="vis-legend-inline"><i style="background:#45d19e"></i>Kamu <i style="background:#ff499e"></i>Bryan</span></h3>
            <div class="rival-duel-list">
              ${bench
                .map((b) => {
                  const myW = Math.max(18, Math.round((b.myPrice / maxPrice) * 100));
                  const brW = Math.max(18, Math.round((b.bryanPrice / maxPrice) * 100));
                  const badgeCls = b.diffPct <= -5 ? 'good' : b.diffPct >= 8 ? 'danger' : 'warn';
                  return `
                  <div class="rival-duel-row">
                    <div class="rival-duel-head">
                      <span class="rival-name">${b.icon} ${b.name}</span>
                      <span class="vis-chip ${badgeCls}" style="padding:2px 8px;font-size:12px;">
                        ${b.diffPct <= 0 ? `▼ ${b.diffPct}%` : `▲ +${b.diffPct}%`}
                      </span>
                    </div>
                    <div class="rival-bars">
                      <div class="rival-bar-line">
                        <div class="rival-bar-fill me" style="width:${myW}%"><span>${shortRp(b.myPrice)}</span></div>
                      </div>
                      <div class="rival-bar-line">
                        <div class="rival-bar-fill bryan" style="width:${brW}%"><span>${shortRp(b.bryanPrice)}</span></div>
                      </div>
                    </div>
                  </div>`;
                })
                .join('')}
            </div>
          </div>

          <div class="panel-card vis-panel" style="border-color:var(--info);">
            <h3>🎛️ Simulasi What-If <span class="pixel-badge">ENGINE LIVE</span></h3>
            <div class="whatif-controls">
              <label class="whatif-row">
                <div class="whatif-label-line">
                  <span>🏷️ Harga Jual <small style="color:var(--text-muted);">(Sensitivitas ${baseSim.weightedSensitivity}×)</small></span>
                  <strong id="wi-price-lbl" class="mono text-warn">0%</strong>
                </div>
                <input id="wi-price" type="range" min="-20" max="30" step="5" value="0" />
              </label>
              <label class="whatif-row">
                <div class="whatif-label-line">
                  <span>👥 Tambah Staf <small style="color:var(--text-muted);">(Sisa ${baseSim.availableStaffCount})</small></span>
                  <strong id="wi-staff-lbl" class="mono text-warn">+0 staf</strong>
                </div>
                <input id="wi-staff" type="range" min="0" max="${maxAddStaff}" step="1" value="0" ${maxAddStaff === 0 ? 'disabled' : ''} />
              </label>
              <label class="whatif-row">
                <div class="whatif-label-line">
                  <span>🏪 Buka Cabang <small style="color:var(--text-muted);">(Sisa ${maxAddBranches})</small></span>
                  <strong id="wi-branch-lbl" class="mono text-warn">+0 cabang</strong>
                </div>
                <input id="wi-branch" type="range" min="0" max="${maxAddBranches}" step="1" value="0" ${maxAddBranches === 0 ? 'disabled' : ''} />
              </label>
            </div>
            <canvas id="whatif-chart" class="chart-canvas" width="400" height="170"></canvas>
            <div id="whatif-pills" class="vis-chip-bar" style="margin-top:10px;margin-bottom:0;"></div>
          </div>
        </div>
      `;

      const updateWhatIf = () => {
        const pDelta = Number(body.querySelector('#wi-price').value);
        const addStaff = Number(body.querySelector('#wi-staff').value);
        const addBranches = Number(body.querySelector('#wi-branch').value);

        const sim = computeWhatIfProjection(state, {
          priceDeltaPct: pDelta,
          addStaff,
          addBranches,
          todayServed
        });

        body.querySelector('#wi-price-lbl').textContent = `${pDelta >= 0 ? '+' : ''}${pDelta}%`;
        body.querySelector('#wi-staff-lbl').textContent =
          addStaff > 0
            ? `+${addStaff} (${shortRp(sim.addedPayroll)}/hr)`
            : '+0 staf';
        body.querySelector('#wi-branch-lbl').textContent =
          addBranches > 0
            ? `+${addBranches} (Modal ${shortRp(sim.branchOpenCapex)})`
            : '+0 cabang';

        drawWhatIfChart(body.querySelector('#whatif-chart'), {
          baseDailyNet: sim.baseDailyNet,
          projDailyNet: sim.projDailyNet,
          baseEndKas: sim.baseEndKas,
          projEndKas: sim.projEndKas,
          remDays: sim.remDays,
          showTarget: state.mode === 'story'
        });

        const cashTargetNow = getCashGaugeTarget(state.mode);
        body.querySelector('#whatif-pills').innerHTML = `
          <span class="vis-chip">🍽️ ${sim.projVol} porsi / hari</span>
          <span class="vis-chip warn">⚖️ BEP ${sim.projBep} porsi</span>
          ${sim.totalUpfrontCapex > 0 ? `<span class="vis-chip danger">🏗️ Modal Awal -${shortRp(sim.totalUpfrontCapex)}</span>` : ''}
          <span class="vis-chip ${sim.projEndKas >= cashTargetNow ? 'good' : sim.projEndKas < 0 ? 'danger' : 'warn'}">🏦 Estimasi Kas ${shortRp(sim.projEndKas)}</span>
        `;
      };

      body.querySelector('#wi-price').oninput = updateWhatIf;
      body.querySelector('#wi-staff').oninput = updateWhatIf;
      body.querySelector('#wi-branch').oninput = updateWhatIf;
      updateWhatIf();
    } else if (activeSubTab === 'pnl') {
      body.innerHTML = `
        <div class="report-grid">
          <div class="panel-card vis-panel">
            <h3>💧 Alur Laba Rugi (Waterfall) <span class="pixel-badge gold">LABA RUGI</span></h3>
            <canvas id="dash-waterfall" class="chart-canvas" width="500" height="240"></canvas>
          </div>
          <div class="panel-card vis-panel">
            <h3>🎯 ${renderBaTerm('matriks_bcg', 'Matriks Menu BCG')} (Laris vs Untung) <span class="pixel-badge">MENU</span></h3>
            <canvas id="dash-bcg-matrix" class="chart-canvas" width="460" height="240"></canvas>
          </div>
        </div>
        <div class="panel-card vis-panel" style="margin-bottom:0;">
          <h3>☕ Kartu Performa Menu <span class="pixel-badge">Hari ${ledger ? ledger.day : state.day}</span></h3>
          ${renderVisualMenuCardsHtml(ledger)}
        </div>
      `;
      drawActiveSubTabCharts();
    } else if (activeSubTab === 'supply') {
      body.innerHTML = `
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <span>📦 Pakai prinsip ${renderBaTerm('fifo', 'FIFO')} (stok lama dulu) biar bahan tidak basi.</span>
          <span>Harga pasar langsung masuk ke ${renderBaTerm('hpp_live', 'HPP', tips.hpp)} (modal bahan).</span>
        </div>
        <div class="tank-grid">
          ${INGREDIENTS.map((ing) => {
            const qty = state.stock[ing.id] || 0;
            const maxTank = ing.id === 'cup' || ing.id === 'esgula' ? 50 : 36;
            const fillPct = Math.min(100, Math.max(4, Math.round((qty / maxTank) * 100)));
            const liveP = getIngredientUnitCost(state, ing.id);
            const pctVsBase = Math.round(((liveP - ing.baseUnitPrice) / ing.baseUnitPrice) * 100);
            const tankCls = qty === 0 ? 'empty' : qty <= 8 ? 'low' : 'ok';
            const deltaCls = pctVsBase <= -5 ? 'good' : pctVsBase >= 8 ? 'danger' : 'warn';
            const ingImg = getIngredientIconUrl(ing.id);
            return `
              <div class="tank-card">
                <div class="tank-visual">
                  <div class="tank-glass">
                    <div class="tank-liquid ${tankCls}" style="height:${fillPct}%"></div>
                    <div class="tank-qty mono">${qty}</div>
                  </div>
                </div>
                <div class="tank-art-wrap">
                  <img src="${ingImg}" alt="${ing.name}" class="tank-art-img" />
                </div>
                <div class="tank-info">
                  <div class="tank-title">${ing.name}</div>
                  <div class="tank-price-row">
                    <strong class="mono">${shortRp(liveP)}</strong>
                    <span class="vis-chip ${deltaCls}" style="padding:2px 8px;font-size:12px;">
                      ${pctVsBase > 0 ? `▲ +${pctVsBase}%` : pctVsBase < 0 ? `▼ ${pctVsBase}%` : '● 0%'}
                    </span>
                  </div>
                  <canvas class="tank-spark" data-ing="${ing.id}" width="150" height="38"></canvas>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      drawActiveSubTabCharts();
    }

    const replayBtn = root.querySelector('#btn-dash-replay-tut');
    if (replayBtn) {
      replayBtn.onclick = () => {
        setTutorialDone(state, 'dashboard', false);
        sfx.click();
        launchSpotlightTour(false);
      };
    }

    const advDetails = root.querySelector('#dash-advanced-wrap');
    if (advDetails) {
      advDetails.ontoggle = () => {
        advancedOpen = Boolean(advDetails.open);
        const badge = advDetails.querySelector('.dash-advanced-summary .pixel-badge');
        if (badge) badge.textContent = advancedOpen ? 'TERBUKA' : 'KLIK BUKA';
        if (advancedOpen) {
          drawActiveSubTabCharts();
          if (activeSubTab === 'whatif') {
            const pInput = body?.querySelector('#wi-price');
            if (pInput && typeof pInput.oninput === 'function') pInput.oninput();
          }
        }
      };
    }

    root.querySelectorAll('.ba-tab-btn').forEach((btn) => {
      btn.onclick = () => {
        activeSubTab = btn.dataset.btab;
        advancedOpen = true;
        sfx.click();
        render();
      };
    });

    if (!autoTourConsumed && state.day === 1 && !isTutorialDone(state, 'dashboard')) {
      autoTourConsumed = true;
      launchSpotlightTour(true);
    }
  }

  render();
}

export function renderNightlyReport(container, state, onNextDay, opts = {}) {
  const ledger = state.dailyLedger;
  const bep = calculateBreakEvenAnalysis(state);
  const cum = getCumulativeAnalytics(state);
  const grossProfit = ledger.revenue - ledger.cogs;
  const netDay =
    grossProfit +
    (ledger.tips || 0) +
    (ledger.vipBonus || 0) +
    (ledger.branchNetProfit || 0) -
    ledger.opex -
    ledger.payroll -
    (ledger.interestPaid || 0) -
    (ledger.rentPaid || 0) -
    ledger.illegalSurcharges;
  const bepPct = Math.min(100, Math.round((ledger.servedCount / Math.max(1, bep.bepUnits)) * 100));
  const cashTarget = getCashGaugeTarget(state.mode);
  const kasPct = Math.max(0, Math.min(100, Math.round((state.kas / cashTarget) * 100)));
  const cashTargetLabel = shortRp(cashTarget).replace(',00 ', ' ');
  const satEmoji = ledger.satisfactionScore >= 85 ? '🤩' : ledger.satisfactionScore >= 70 ? '😊' : '😐';
  const tips = buildLiveMetricTooltips(state, cum, bep, ledger, cashTarget, kasPct, netDay);
  let advancedOpen = state.day > 1;
  let autoTourConsumed = false;

  const launchReportTour = (auto = false) => {
    const steps = getTutorialSteps('dashboard', {
      prefix: 'report',
      state,
      bep,
      servedCount: ledger.servedCount || 0,
      netVal: netDay,
      cashTargetLabel
    });
    return startSpotlightTutorial({
      tourKey: 'dashboard',
      state,
      steps,
      scope: container,
      mountRoot: opts.spotlightMountRoot || null,
      autoLaunch: auto,
      onComplete: () => setTutorialDone(state, 'dashboard', true),
      onSkip: () => setTutorialDone(state, 'dashboard', true)
    });
  };

  function renderReportView() {
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;margin-bottom:12px;flex-wrap:wrap;">
        <div>
          <span class="pixel-badge gold">🌙 TUTUP BUKU • HARI ${ledger.day}${state.mode === 'story' ? '/7' : ''}</span>
          <h2 style="margin-top:6px;color:var(--gold-bright);">Ringkasan Malam Hari ${ledger.day}</h2>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button id="btn-report-replay-tut" type="button" class="btn btn-secondary dash-replay-btn" title="Putar ulang panduan Laporan Malam">
            ? Panduan
          </button>
          <button id="btn-next-day" class="btn btn-primary btn-lg">
            ${state.mode === 'sandbox' ? `Hari ${state.day + 1} →` : state.day < 7 ? `Hari ${state.day + 1} →` : 'Evaluasi Akhir →'}
          </button>
        </div>
      </div>

      <div class="vis-gauge-grid core-3">
        <div class="vis-gauge-card" data-core-metric="laba" data-tut-target="report-laba" data-tour="report-laba">
          <canvas id="nr-net" width="184" height="102"></canvas>
          <div class="vis-gauge-readout" style="color:${netDay >= 0 ? '#5be3b3' : '#ff8585'};">${shortRp(netDay)}</div>
          <div class="vis-gauge-title">💰 ${renderBaTerm('laba_rugi', 'LABA / RUGI HARI INI', tips.laba)}</div>
          <div class="vis-gauge-plain">uang masuk dikurangi semua biaya</div>
          <div class="vis-gauge-sub mono ${netDay >= 0 ? 'text-good' : 'text-danger'}">${formatRp(netDay)}</div>
        </div>
        <div class="vis-gauge-card" data-core-metric="bep" data-tut-target="report-bep" data-tour="report-bep">
          <canvas id="nr-bep" width="184" height="102"></canvas>
          <div class="vis-gauge-readout" style="color:${bepPct >= 100 ? '#5be3b3' : '#ffd166'};">${bepPct >= 100 ? '✓ BEP' : `${bepPct}%`}</div>
          <div class="vis-gauge-title">⚖️ ${renderBaTerm('bep', 'TITIK IMPAS (BEP)', tips.bep)}</div>
          <div class="vis-gauge-plain">minimal porsi biar modal balik</div>
          <div class="vis-gauge-sub mono">${shortRp(ledger.revenue + ledger.tips)} • ${ledger.servedCount}/${bep.bepUnits} porsi</div>
        </div>
        <div class="vis-gauge-card" data-core-metric="kas" data-tut-target="report-kas" data-tour="report-kas">
          <canvas id="nr-kas" width="184" height="102"></canvas>
          <div class="vis-gauge-readout" style="color:${kasPct >= 100 ? '#5be3b3' : '#ffd166'};">${shortRp(state.kas)}</div>
          <div class="vis-gauge-title">🏦 ${renderBaTerm('solvabilitas', 'SALDO KAS AKHIR', tips.kas)}</div>
          <div class="vis-gauge-plain">uang tunai siap dipakai besok</div>
          <div class="vis-gauge-sub mono">${formatRp(state.kas)} ${state.mode === 'story' ? `/ ${cashTargetLabel}` : `• Skor ${(state.endlessScore || 0).toLocaleString('id-ID')}`}</div>
        </div>
      </div>

      <div class="vis-chip-bar" style="margin-bottom:12px;">
        <span class="vis-chip ${ledger.satisfactionScore >= 75 ? 'good' : 'warn'}">${satEmoji} Kepuasan ${ledger.satisfactionScore}/100</span>
        <span class="vis-chip warn">⚡ ${renderBaTerm('opex', 'OpEx', tips.opex)} ${shortRp(ledger.opex)}</span>
        ${
          ledger.illegalSurcharges > 0
            ? ledger.illegalBreakdown
                .map((b) => `<span class="vis-chip danger">🚨 ${b.label}: -${shortRp(b.amount)}</span>`)
                .join('')
            : `<span class="vis-chip good">🛡️ Bebas Pungli</span>`
        }
        ${
          ledger.wasteCost > 0
            ? `<span class="vis-chip warn">🗑️ Basi: -${shortRp(ledger.wasteCost)}</span>`
            : `<span class="vis-chip good">✨ Nol Basi</span>`
        }
        ${
          ledger.branchNetProfit > 0
            ? `<span class="vis-chip good">🏪 Cabang +${shortRp(ledger.branchNetProfit)}</span>`
            : ''
        }
      </div>

      <details id="report-advanced-wrap" class="dash-advanced-wrap" ${advancedOpen ? 'open' : ''}>
        <summary id="report-advanced-summary" class="dash-advanced-summary" data-tour="report-advanced">
          <span>📊 Analisis Lengkap (Arus Kas, Top 6 Menu &amp; Rincian Penjualan)</span>
          <span class="pixel-badge">${advancedOpen ? 'TERBUKA' : 'KLIK BUKA'}</span>
        </summary>
        <div class="dash-advanced-body">
          <div class="report-grid">
            <div class="panel-card vis-panel">
              <h3>💧 Arus Kas Hari ${ledger.day}</h3>
              <div class="chart-wrap">
                <canvas id="report-waterfall" class="chart-canvas" width="560" height="256"></canvas>
              </div>
            </div>
            <div class="panel-card vis-panel">
              <h3>☕ Omzet vs Modal Bahan (Top 6 Menu)</h3>
              <div class="chart-wrap">
                <canvas id="report-menu-chart" class="chart-canvas" width="540" height="256"></canvas>
                <div id="report-menu-tooltip" class="chart-tooltip"></div>
              </div>
            </div>
          </div>

          <div class="panel-card vis-panel" style="margin-bottom:0;">
            <h3>🏆 Kartu Menu Terlaris Hari ${ledger.day}</h3>
            ${renderVisualMenuCardsHtml(ledger)}
          </div>
        </div>
      </details>
    `;

    const marginPct = ledger.revenue > 0 ? Math.max(0, Math.min(100, Math.round((netDay / ledger.revenue) * 100))) : 0;
    const netBadge = netDay >= 0 ? `+${marginPct}%` : 'RUGI';
    drawArcGauge(container.querySelector('#nr-bep'), bepPct, bepPct >= 100 ? 'BEP' : `${bepPct}%`, bepPct >= 100 ? '#45d19e' : '#ffd166');
    drawArcGauge(container.querySelector('#nr-net'), netDay >= 0 ? Math.max(12, marginPct) : 100, netBadge, netDay >= 0 ? '#45d19e' : '#e85d5d');
    drawArcGauge(container.querySelector('#nr-kas'), kasPct, `${kasPct}%`, kasPct >= 100 ? '#45d19e' : '#ffd166');

    const drawReportCharts = () => {
      drawWaterfallChart(container.querySelector('#report-waterfall'), buildCashWaterfallSteps(state, ledger));
      drawMenuBarChart(
        container.querySelector('#report-menu-chart'),
        ledger,
        container.querySelector('#report-menu-tooltip')
      );
    };
    drawReportCharts();

    const advWrap = container.querySelector('#report-advanced-wrap');
    if (advWrap) {
      advWrap.ontoggle = () => {
        advancedOpen = Boolean(advWrap.open);
        const badge = advWrap.querySelector('.dash-advanced-summary .pixel-badge');
        if (badge) badge.textContent = advancedOpen ? 'TERBUKA' : 'KLIK BUKA';
        if (advancedOpen) drawReportCharts();
      };
    }

    const repReplay = container.querySelector('#btn-report-replay-tut');
    if (repReplay) {
      repReplay.onclick = () => {
        setTutorialDone(state, 'dashboard', false);
        sfx.click();
        launchReportTour(false);
      };
    }

    container.querySelector('#btn-next-day').onclick = () => {
      closeActiveSpotlight('next_day');
      if (typeof onNextDay === 'function') onNextDay();
    };

    if (!autoTourConsumed && state.day === 1 && !isTutorialDone(state, 'dashboard')) {
      autoTourConsumed = true;
      launchReportTour(true);
    }
  }

  renderReportView();
}

function renderVisualMenuCardsHtml(ledger) {
  if (!ledger) return '<div class="vis-empty">☕ Belum ada transaksi</div>';
  const rows = Object.values(ledger.menuStats)
    .filter((m) => m.sold > 0 || m.lostStock > 0)
    .sort((a, b) => b.revenue - a.revenue);

  if (rows.length === 0) return '<div class="vis-empty">☕ Buka kedai untuk melihat penjualan</div>';

  const maxRev = Math.max(...rows.map((r) => r.revenue), 50000);
  return `
    <div class="vis-menu-grid">
      ${rows
        .map((r) => {
          const meta = MENUS.find((m) => m.id === r.id);
          const icon = meta ? meta.icon : '☕';
          const profit = r.revenue - r.cogs;
          const profitPct = r.revenue > 0 ? Math.max(10, Math.round((profit / r.revenue) * 100)) : 0;
          const revW = Math.max(12, Math.round((r.revenue / maxRev) * 100));
          const dishUrl = getMenuIconUrl(r.id);
          return `
            <div class="vis-menu-card">
              <div class="vis-menu-top">
                <img src="${dishUrl}" alt="${r.name}" class="vis-menu-art" />
                <div class="vis-menu-meta">
                  <div class="vis-menu-name">${r.name}</div>
                  <div class="vis-menu-nums mono">
                    <span class="text-good">+${shortRp(profit)}</span>
                    <span class="text-muted">Margin ${profitPct}%</span>
                  </div>
                </div>
                <span class="vis-sold-badge mono">${r.sold}x</span>
              </div>
              <div class="vis-split-track">
                <div class="vis-split-fill" style="width:${revW}%">
                  <div class="vis-split-profit" style="width:${profitPct}%"></div>
                </div>
              </div>
              ${r.lostStock > 0 ? `<div class="vis-stockout-tag">🫗 ${r.lostStock} batal</div>` : ''}
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

// ============================================================
// VISUAL CANVAS CHARTS & SPEEDOMETER GAUGES
// ============================================================

function drawArcGauge(canvas, pct, centerText, color) {
  const setup = setupHiDpiCanvas(canvas, 184, 102);
  if (!setup || !setup.ctx) return;
  const { ctx, W, H } = setup;
  ctx.clearRect(0, 0, W, H);

  const cx = W / 2;
  const cy = H - 12;
  const r = Math.min(W * 0.36, H - 22);
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));

  // Track arc
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.14)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Active crisp arc (zero blur so arc & inner badge stay razor-sharp)
  if (clamped > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, Math.PI + (clamped / 100) * Math.PI);
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // Compact inner badge (always short <= 6 chars so it NEVER touches the arc)
  const str = String(centerText || '');
  const fSize = str.length >= 6 ? 15 : 18;
  ctx.fillStyle = '#FFF7E4';
  ctx.font = `700 ${fSize}px ${CHART_FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, cx, cy - Math.round(r * 0.34));
  ctx.textBaseline = 'alphabetic';
}

function drawWaterfallChart(canvas, steps) {
  if (!canvas || !steps || steps.length === 0) return;
  const setup = setupHiDpiCanvas(canvas, 560, 264);
  if (!setup || !setup.ctx) return;
  const { ctx, W, H } = setup;
  ctx.clearRect(0, 0, W, H);

  const vals = steps.map((s) => Math.abs(s.val));
  const maxVal = Math.max(...vals, 150000);
  const padL = 16;
  const padR = 16;
  const padT = 40;
  const padB = 56;
  const chartH = H - padT - padB;
  const slotW = (W - padL - padR) / steps.length;
  const bw = Math.min(54, Math.max(18, slotW * 0.56));
  const valFontSize = steps.length >= 10 ? 11.5 : 12;
  const lblFontSize = steps.length >= 10 ? 11.5 : 12;
  const maxChars = steps.length >= 9 ? 8 : 11;

  // Subtle horizontal guide lines
  ctx.strokeStyle = 'rgba(244, 231, 203, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const gy = Math.round(padT + (chartH / 3) * i) + 0.5;
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(W - padR, gy);
    ctx.stroke();
  }

  // Baseline
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.42)';
  ctx.beginPath();
  ctx.moveTo(padL, H - padB + 0.5);
  ctx.lineTo(W - padR, H - padB + 0.5);
  ctx.stroke();

  steps.forEach((s, idx) => {
    const cx = padL + idx * slotW + slotW / 2;
    const x = Math.round(cx - bw / 2);
    const h = Math.max(10, Math.round((Math.abs(s.val) / maxVal) * chartH));
    const y = H - padB - h;

    let col = '#45d19e';
    if (s.type === 'neg') col = '#f4a261';
    if (s.type === 'danger') col = '#ef6461';
    if (s.type === 'total') col = s.val >= 0 ? '#ffd166' : '#ef6461';

    const grd = ctx.createLinearGradient(x, y, x, H - padB);
    grd.addColorStop(0, col);
    grd.addColorStop(1, 'rgba(33, 21, 15, 0.55)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, h, [5, 5, 2, 2]);
    ctx.fill();

    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Crisp value label above bar with high-contrast dark backdrop pill
    const prefix = s.val > 0 && s.type !== 'total' ? '+' : '';
    const valStr = `${prefix}${compactRpVal(s.val)}`;
    ctx.font = `700 ${valFontSize}px ${CHART_FONT_MONO}`;
    const tw = ctx.measureText(valStr).width;
    const pillW = tw + 10;
    const pillH = valFontSize + 7;
    const pillY = Math.max(6, y - pillH - 5);
    ctx.fillStyle = 'rgba(18, 11, 8, 0.92)';
    ctx.beginPath();
    ctx.roundRect(cx - pillW / 2, pillY, pillW, pillH, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 231, 203, 0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#FFF9EC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(valStr, cx, pillY + pillH / 2 + 0.5);

    // High-contrast 1-2 line bottom axis label
    ctx.fillStyle = '#F6ECD4';
    ctx.font = `700 ${lblFontSize}px ${CHART_FONT_SANS}`;
    const lines = wrapChartLabelByWidth(ctx, s.label, Math.max(46, slotW - 6), 2, maxChars);
    ctx.textBaseline = 'top';
    const lineStep = lblFontSize + 4;
    const startY = H - padB + 9;
    lines.forEach((ln, li) => {
      ctx.fillText(ln, cx, startY + li * lineStep);
    });
  });
  ctx.textBaseline = 'alphabetic';
}

function drawWhatIfChart(canvas, data) {
  const setup = setupHiDpiCanvas(canvas, 400, 196);
  if (!setup || !setup.ctx) return;
  const { ctx, W, H } = setup;
  ctx.clearRect(0, 0, W, H);

  const maxV = Math.max(
    Math.abs(data.baseEndKas),
    Math.abs(data.projEndKas),
    data.showTarget ? BANK_TARGET_KAS : 0,
    1000000
  );
  const padT = 34;
  const padB = 36;
  const chartH = H - padT - padB;

  const groups = [
    {
      label: 'Laba/Hari',
      rawCur: data.baseDailyNet,
      rawSim: data.projDailyNet,
      cur: Math.max(0, data.baseDailyNet),
      sim: Math.max(0, data.projDailyNet),
      scaleMax: Math.max(Math.abs(data.baseDailyNet), Math.abs(data.projDailyNet), 350000)
    },
    {
      label: `Kas +${data.remDays}Hr`,
      rawCur: data.baseEndKas,
      rawSim: data.projEndKas,
      cur: Math.max(0, data.baseEndKas),
      sim: Math.max(0, data.projEndKas),
      scaleMax: maxV,
      target: data.showTarget ? BANK_TARGET_KAS : null
    }
  ];

  const bw = Math.min(54, Math.max(36, Math.round(W * 0.12)));
  const gap = 12;
  const groupSpan = bw * 2 + gap;
  const centers = [W * 0.28, W * 0.72];

  groups.forEach((g, idx) => {
    const gx = Math.round(centers[idx] - groupSpan / 2);

    const curH = Math.max(8, (g.cur / g.scaleMax) * chartH);
    const simH = Math.max(8, (g.sim / g.scaleMax) * chartH);

    ctx.fillStyle = '#4ea8de';
    ctx.beginPath();
    ctx.roundRect(gx, H - padB - curH, bw, curH, [5, 5, 0, 0]);
    ctx.fill();

    const better = g.rawSim >= g.rawCur && g.rawSim >= 0;
    ctx.fillStyle = better ? '#45d19e' : '#ef6461';
    ctx.beginPath();
    ctx.roundRect(gx + bw + gap, H - padB - simH, bw, simH, [5, 5, 0, 0]);
    ctx.fill();

    ctx.font = `700 12px ${CHART_FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d4efff';
    ctx.fillText(compactRpVal(g.rawCur), gx + bw / 2, H - padB - curH - 7);
    ctx.fillStyle = better ? '#8bf5cb' : '#ffb0b0';
    ctx.fillText(compactRpVal(g.rawSim), gx + bw + gap + bw / 2, H - padB - simH - 7);

    if (g.target) {
      const ty = H - padB - (g.target / g.scaleMax) * chartH;
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx - 8, ty);
      ctx.lineTo(gx + groupSpan + 10, ty);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#ffd166';
      ctx.font = `700 12px ${CHART_FONT_MONO}`;
      ctx.textAlign = 'right';
      ctx.fillText('Target 5jt', gx + groupSpan + 10, ty - 6);
    }

    ctx.fillStyle = '#F6ECD4';
    ctx.font = `700 12.5px ${CHART_FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(g.label, centers[idx], H - 10);
  });

  ctx.fillStyle = '#4ea8de';
  ctx.fillRect(14, 8, 11, 11);
  ctx.fillStyle = '#F6ECD4';
  ctx.font = `700 12px ${CHART_FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('Kini', 30, 18);
  ctx.fillStyle = '#45d19e';
  ctx.fillRect(72, 8, 11, 11);
  ctx.fillStyle = '#F6ECD4';
  ctx.fillText('Simulasi', 88, 18);
}

function drawMiniSparkline(canvas, history, basePrice) {
  const setup = setupHiDpiCanvas(canvas, canvas?.width || 160, canvas?.height || 38);
  if (!setup || !setup.ctx) return;
  const { ctx, W, H } = setup;
  ctx.clearRect(0, 0, W, H);

  const pts = history.length >= 2 ? history.slice(-8) : [basePrice, history[0] || basePrice];
  const minP = Math.min(...pts, basePrice) * 0.92;
  const maxP = Math.max(...pts, basePrice) * 1.08;
  const span = Math.max(100, maxP - minP);

  const baseY = H - 6 - ((basePrice - minP) / span) * (H - 12);
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(4, baseY);
  ctx.lineTo(W - 4, baseY);
  ctx.stroke();
  ctx.restore();

  const last = pts[pts.length - 1];
  const lineCol = last <= basePrice ? '#45d19e' : '#ff8585';
  ctx.strokeStyle = lineCol;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  pts.forEach((v, i) => {
    const x = 6 + (i / (pts.length - 1)) * (W - 12);
    const y = H - 6 - ((v - minP) / span) * (H - 12);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  const lx = W - 6;
  const ly = H - 6 - ((last - minP) / span) * (H - 12);
  ctx.fillStyle = lineCol;
  ctx.beginPath();
  ctx.arc(lx, ly, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawSmoothAreaChart(canvas, dailyMargins) {
  const setup = setupHiDpiCanvas(canvas, 540, 256);
  if (!setup || !setup.ctx) return;
  const { ctx, W, H } = setup;
  ctx.clearRect(0, 0, W, H);

  if (!dailyMargins || dailyMargins.length === 0) {
    ctx.fillStyle = '#E2D2B8';
    ctx.font = `600 13.5px ${CHART_FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('Grafik aktif setelah Hari 1 selesai', W / 2, H / 2);
    return;
  }

  const recent = dailyMargins.slice(-10);
  const maxRev = Math.max(...recent.map((d) => d.revenue), 350000);
  const padL = 56;
  const padR = 26;
  const padT = 32;
  const padB = 38;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  ctx.strokeStyle = 'rgba(244, 231, 203, 0.12)';
  ctx.lineWidth = 1;
  ctx.font = `700 12px ${CHART_FONT_MONO}`;
  ctx.fillStyle = '#E8DAC0';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 3; i++) {
    const gy = Math.round(padT + (chartH / 3) * i) + 0.5;
    const tickVal = Math.round(((3 - i) / 3) * maxRev);
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(W - padR, gy);
    ctx.stroke();
    ctx.fillText(tickVal >= 1000 ? `${Math.round(tickVal / 1000)}rb` : '0', padL - 8, gy + 4);
  }

  ctx.fillStyle = '#45d19e';
  ctx.fillRect(padL, 8, 11, 11);
  ctx.fillStyle = '#F6ECD4';
  ctx.font = `700 12.5px ${CHART_FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('Omzet Harian (termasuk tips)', padL + 16, 18);

  const pts = recent.map((d, idx) => ({
    x: recent.length === 1 ? padL + chartW / 2 : padL + (idx / (recent.length - 1)) * chartW,
    y: padT + chartH - (d.revenue / maxRev) * chartH,
    d
  }));

  if (pts.length >= 2) {
    const grd = ctx.createLinearGradient(0, padT, 0, H - padB);
    grd.addColorStop(0, 'rgba(69, 209, 158, 0.42)');
    grd.addColorStop(1, 'rgba(69, 209, 158, 0.02)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, H - padB);
    pts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(pts[pts.length - 1].x, H - padB);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#45d19e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
  }

  for (const p of pts) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#141c18';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#FFF9EC';
    ctx.font = `700 12px ${CHART_FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(p.d.revenue / 1000)}rb`, p.x, p.y - 10);
    ctx.fillStyle = '#F6ECD4';
    ctx.font = `700 12px ${CHART_FONT_SANS}`;
    ctx.fillText(`Hr ${p.d.day}`, p.x, H - 12);
  }
}

function drawCostDonutChart(canvas, cum) {
  const setup = setupHiDpiCanvas(canvas, 380, 264);
  if (!setup || !setup.ctx) return;
  const { ctx, W, H } = setup;
  ctx.clearRect(0, 0, W, H);

  const slices = [
    { label: 'Laba Bersih', val: Math.max(0, cum.netProfit), col: '#45d19e' },
    { label: 'Modal Bahan', val: Math.max(0, cum.totalCogs), col: '#ffd166' },
    { label: 'Gaji Staf', val: Math.max(0, cum.totalPayroll), col: '#4ea8de' },
    { label: 'Operasional', val: Math.max(0, cum.totalOpex + cum.totalRent + cum.totalInterest), col: '#f4a261' },
    { label: 'Pungli', val: Math.max(0, cum.totalIllegal), col: '#ef6461' }
  ].filter((s) => s.val > 0);

  const total = slices.reduce((a, b) => a + b.val, 0);
  if (total <= 0) {
    ctx.fillStyle = '#E8DAC0';
    ctx.font = `600 13.5px ${CHART_FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('Belum ada data transaksi', W / 2, H / 2);
    return;
  }

  const outerR = Math.min(78, Math.round(H * 0.31), Math.round(W * 0.21));
  const innerR = Math.round(outerR * 0.62);
  const cx = Math.max(outerR + 22, Math.round(W * 0.28));
  const cy = H / 2;
  const legX = Math.max(cx + outerR + 22, Math.round(W * 0.54));
  let ang = -Math.PI / 2;

  for (const s of slices) {
    const sweep = (s.val / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, ang, ang + sweep);
    ctx.arc(cx, cy, innerR, ang + sweep, ang, true);
    ctx.closePath();
    ctx.fillStyle = s.col;
    ctx.fill();
    ang += sweep;
  }

  ctx.fillStyle = '#E8DAC0';
  ctx.font = `700 12px ${CHART_FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('OMZET', cx, cy - 7);
  ctx.fillStyle = '#ffd166';
  ctx.font = `700 13.5px ${CHART_FONT_MONO}`;
  ctx.fillText(compactRpVal(total), cx, cy + 12);

  const rowStep = Math.min(40, Math.floor((H - 36) / Math.max(1, slices.length)));
  const startY = Math.max(18, Math.round((H - slices.length * rowStep) / 2));
  slices.forEach((s, i) => {
    const ly = startY + i * rowStep;
    const pct = Math.round((s.val / total) * 100);
    ctx.fillStyle = s.col;
    ctx.beginPath();
    ctx.roundRect(legX, ly + 1, 12, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#F6ECD4';
    ctx.font = `700 12.5px ${CHART_FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${s.label} ${pct}%`, legX + 18, ly + 11);
    ctx.fillStyle = '#E8DAC0';
    ctx.font = `600 12px ${CHART_FONT_MONO}`;
    ctx.fillText(shortRp(s.val), legX + 18, ly + 26);
  });
}

function drawMenuBarChart(canvas, ledger, tooltipEl = null) {
  if (!canvas || !ledger) return;
  const setup = setupHiDpiCanvas(canvas, 540, 264);
  if (!setup || !setup.ctx) return;
  const { ctx, W, H } = setup;

  const items = Object.values(ledger.menuStats)
    .filter((m) => m.revenue > 0)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  if (items.length === 0) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#E8DAC0';
    ctx.font = `600 13.5px ${CHART_FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('Belum ada data penjualan menu', W / 2, H / 2);
    return;
  }

  const maxRev = Math.max(...items.map((i) => i.revenue), 100000);
  const padL = 16;
  const padR = 16;
  const padB = 56;
  const padT = 46;
  const chartH = H - padB - padT;
  const barGroupW = (W - padL - padR) / items.length;
  const hitZones = [];

  const renderBars = (hoverIdx = -1) => {
    ctx.clearRect(0, 0, W, H);

    // Subtle horizontal grid lines
    ctx.strokeStyle = 'rgba(244, 231, 203, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const gy = Math.round(padT + (chartH / 3) * i) + 0.5;
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(W - padR, gy);
      ctx.stroke();
    }

    // Baseline
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.42)';
    ctx.beginPath();
    ctx.moveTo(padL, H - padB + 0.5);
    ctx.lineTo(W - padR, H - padB + 0.5);
    ctx.stroke();

    // High-contrast top-right legend (clear of highest bar pill)
    const legW = 176;
    const legX = W - legW - 14;
    const legY = 8;
    ctx.fillStyle = 'rgba(18, 11, 8, 0.9)';
    ctx.beginPath();
    ctx.roundRect(legX, legY, legW, 24, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#45d19e';
    ctx.beginPath();
    ctx.roundRect(legX + 10, legY + 6, 12, 12, 2);
    ctx.fill();
    ctx.fillStyle = '#FFF9EC';
    ctx.font = `700 12.5px ${CHART_FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText('Omzet', legX + 27, legY + 16);

    ctx.fillStyle = '#f4a261';
    ctx.beginPath();
    ctx.roundRect(legX + 94, legY + 6, 12, 12, 2);
    ctx.fill();
    ctx.fillStyle = '#FFF9EC';
    ctx.fillText('HPP', legX + 111, legY + 16);

    hitZones.length = 0;
    items.forEach((item, idx) => {
      const slotLeft = padL + idx * barGroupW;
      const cx = slotLeft + barGroupW / 2;
      const bw = Math.min(28, Math.max(14, barGroupW * 0.34));
      const gap = 4;
      const groupW = bw * 2 + gap;
      const x = Math.round(cx - groupW / 2);
      const revH = Math.max(8, Math.round((item.revenue / maxRev) * chartH));
      const cogsH = Math.max(5, Math.round((item.cogs / maxRev) * chartH));

      if (hoverIdx === idx) {
        ctx.fillStyle = 'rgba(255, 209, 102, 0.1)';
        ctx.beginPath();
        ctx.roundRect(slotLeft + 3, padT - 6, barGroupW - 6, chartH + 10, 6);
        ctx.fill();
      }

      // Omzet bar
      ctx.fillStyle = '#45d19e';
      ctx.beginPath();
      ctx.roundRect(x, H - padB - revH, bw, revH, [5, 5, 2, 2]);
      ctx.fill();

      // HPP bar
      ctx.fillStyle = '#f4a261';
      ctx.beginPath();
      ctx.roundRect(x + bw + gap, H - padB - cogsH, bw, cogsH, [5, 5, 2, 2]);
      ctx.fill();

      // Crisp Omzet value pill above bar
      const revLabel = compactRpVal(item.revenue);
      ctx.font = `700 12px ${CHART_FONT_MONO}`;
      const rw = ctx.measureText(revLabel).width + 10;
      const py = Math.max(36, H - padB - revH - 22);
      ctx.fillStyle = 'rgba(18, 11, 8, 0.92)';
      ctx.beginPath();
      ctx.roundRect(cx - rw / 2, py, rw, 18, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 231, 203, 0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#FFF9EC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(revLabel, cx, py + 9.5);

      // Complete 2-line wrapped menu name (width-aware, NEVER mid-word sliced!)
      const maxChars = items.length >= 6 ? 11 : 13;
      ctx.fillStyle = hoverIdx === idx ? '#FFD166' : '#F6ECD4';
      ctx.font = `700 12px ${CHART_FONT_SANS}`;
      const nameLines = wrapChartLabelByWidth(ctx, item.name || '', Math.max(52, barGroupW - 6), 2, maxChars);
      ctx.textBaseline = 'top';
      nameLines.forEach((ln, li) => {
        ctx.fillText(ln, cx, H - padB + 9 + li * 16);
      });

      hitZones.push({
        idx,
        left: slotLeft,
        right: slotLeft + barGroupW,
        item
      });
    });
    ctx.textBaseline = 'alphabetic';
  };

  renderBars(-1);

  if (tooltipEl) {
    canvas.onmousemove = (ev) => {
      const rect = canvas.getBoundingClientRect();
      const mx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * W;
      const hit = hitZones.find((z) => mx >= z.left && mx <= z.right);
      if (!hit) {
        tooltipEl.style.display = 'none';
        renderBars(-1);
        return;
      }
      renderBars(hit.idx);
      const it = hit.item;
      const profit = Math.max(0, it.revenue - it.cogs);
      const marginPct = it.revenue > 0 ? Math.round((profit / it.revenue) * 100) : 0;
      tooltipEl.innerHTML = `
        <strong>${it.name}</strong>
        <div class="mono">Terjual: ${it.sold} porsi</div>
        <div class="mono text-good">Omzet: ${formatRp(it.revenue)}</div>
        <div class="mono text-warn">HPP: ${formatRp(it.cogs)}</div>
        <div class="mono">Laba Kotor: ${formatRp(profit)} (${marginPct}%)</div>
      `;
      tooltipEl.style.display = 'block';
      const tipX = Math.min(rect.width - 195, Math.max(8, ev.clientX - rect.left - 85));
      const tipY = Math.max(8, ev.clientY - rect.top - 96);
      tooltipEl.style.left = `${tipX}px`;
      tooltipEl.style.top = `${tipY}px`;
    };
    canvas.onmouseleave = () => {
      tooltipEl.style.display = 'none';
      renderBars(-1);
    };
  }
}

// Business Analyst 4-Quadrant Menu Engineering (BCG) Visual Matrix!
function drawMenuBcgMatrix(canvas, ledger) {
  const setup = setupHiDpiCanvas(canvas, 460, 264);
  if (!setup || !setup.ctx) return;
  const { ctx, W, H } = setup;
  ctx.clearRect(0, 0, W, H);

  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const cw = W - padL - padR;
  const ch = H - padT - padB;
  const midX = padL + cw / 2;
  const midY = padT + ch / 2;

  ctx.fillStyle = 'rgba(255, 209, 102, 0.1)';
  ctx.fillRect(padL, padT, cw / 2, ch / 2);
  ctx.fillStyle = 'rgba(69, 209, 158, 0.14)';
  ctx.fillRect(midX, padT, cw / 2, ch / 2);
  ctx.fillStyle = 'rgba(232, 93, 93, 0.11)';
  ctx.fillRect(padL, midY, cw / 2, ch / 2);
  ctx.fillStyle = 'rgba(78, 168, 222, 0.1)';
  ctx.fillRect(midX, midY, cw / 2, ch / 2);

  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(midX, padT); ctx.lineTo(midX, padT + ch);
  ctx.moveTo(padL, midY); ctx.lineTo(padL + cw, midY);
  ctx.stroke();
  ctx.restore();

  ctx.font = `700 12px ${CHART_FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe28a'; ctx.fillText('TEKA-TEKI (Promosikan)', padL + 10, padT + 18);
  ctx.fillStyle = '#ff9c9c'; ctx.fillText('BEBAN (Evaluasi)', padL + 10, padT + ch - 10);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7be3b3'; ctx.fillText('BINTANG (Andalan)', padL + cw - 10, padT + 18);
  ctx.fillStyle = '#93c5fd'; ctx.fillText('KUDA BEBAN (Cek Harga)', padL + cw - 10, padT + ch - 10);

  // Y-axis label (vertical)
  ctx.save();
  ctx.translate(15, midY);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#F6ECD4';
  ctx.font = `700 11.5px ${CHART_FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText('LABA / PORSI ↑', 0, 0);
  ctx.restore();

  // X-axis label
  ctx.fillStyle = '#F6ECD4';
  ctx.font = `700 12px ${CHART_FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText('JUMLAH TERJUAL (POPULARITAS) →', midX, H - 10);

  const items = ledger
    ? Object.values(ledger.menuStats).filter((m) => m.sold > 0)
    : [];
  if (items.length === 0) {
    const emptyMsg = 'Buka kedai untuk melihat peta kuadran menu!';
    ctx.font = `700 13px ${CHART_FONT_SANS}`;
    const pillW = Math.min(cw - 24, ctx.measureText(emptyMsg).width + 28);
    const pillH = 34;
    ctx.fillStyle = 'rgba(20, 13, 10, 0.94)';
    ctx.beginPath();
    ctx.roundRect(midX - pillW / 2, midY - pillH / 2, pillW, pillH, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FFF7E4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emptyMsg, midX, midY + 0.5);
    ctx.textBaseline = 'alphabetic';
    return;
  }

  const maxSold = Math.max(...items.map((i) => i.sold), 6);
  const unitProfits = items.map((i) => Math.max(0, (i.revenue - i.cogs) / Math.max(1, i.sold)));
  const maxUnitP = Math.max(...unitProfits, 14000);

  items.forEach((it, idx) => {
    const up = unitProfits[idx];
    const px = padL + 24 + (it.sold / maxSold) * (cw - 48);
    const py = padT + ch - 30 - (up / maxUnitP) * (ch - 68);
    const isStar = it.sold >= maxSold * 0.5 && up >= maxUnitP * 0.5;

    ctx.fillStyle = isStar ? 'rgba(69, 209, 158, 0.92)' : 'rgba(255, 209, 102, 0.85)';
    ctx.beginPath();
    ctx.arc(px, py, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#101814';
    ctx.lineWidth = 2;
    ctx.stroke();

    const meta = MENUS.find((m) => m.id === it.id);
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(meta ? meta.icon : '☕', px, py + 5);

    ctx.fillStyle = '#FFF9EC';
    ctx.font = `700 12px ${CHART_FONT_MONO}`;
    ctx.fillText(`${it.sold}x`, px, py + 26);
  });
}
