#!/usr/bin/env node
/**
 * KOHPITIAM — Cross-Runtime Golden Parity Fixture Generator (Web JS -> Godot 4.8 GDScript)
 *
 * STRICTLY READ-ONLY on ../kohpitiam/
 * Executes the real web formulas in state.js, endings.js, and dashboard.js on deterministic
 * scenarios and writes exact expected outputs to kohpitiam_godot/data/_parity_golden_scenarios.json.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GODOT_ROOT = path.resolve(__dirname, '..');
const WEB_ROOT = path.resolve(GODOT_ROOT, '..', 'kohpitiam');
const OUT_PATH = path.join(GODOT_ROOT, 'data', '_parity_golden_scenarios.json');

// Minimal browser-like globals for clean ESM import in Node (matches run_core_tests.mjs)
const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => memStorage.set(k, String(v)),
  removeItem: (k) => memStorage.delete(k),
  clear: () => memStorage.clear(),
};
globalThis.Image = class {
  set src(v) { this._src = v; }
};

async function importWeb(relPath) {
  return await import(pathToFileURL(path.join(WEB_ROOT, relPath)).href);
}

function makeBaseState(stateMod, gameDataMod, mode = 'story') {
  const st = stateMod.createInitialState(mode);
  // Deterministic baseline market prices (exact baseUnitPrice)
  for (const ing of gameDataMod.INGREDIENTS) {
    st.marketPrices[ing.id] = ing.baseUnitPrice;
    st.marketPrevPrices[ing.id] = ing.baseUnitPrice;
  }
  return st;
}

async function main() {
  const stateMod = await importWeb('js/engine/state.js');
  const gameDataMod = await importWeb('js/data/gameData.js');
  const endingsMod = await importWeb('js/data/endings.js');
  const dashboardMod = await importWeb('js/ui/dashboard.js');

  const scenarios = {
    schema_version: 1,
    source: 'kohpitiam/js/engine/state.js + endings.js + dashboard.js',
  };

  // =========================================================================
  // 1. Ingredient Unit Cost, HPP Live & portionSop Sync
  // =========================================================================
  const hppCases = [];
  const hppConfigs = [
    { name: 'standar_dinein', tier: 'standar', sop: 'standar', cheapKopi: false, pakhokBond: 2, roaster: 0, takeout: false, menu: 'kopi_susu_panas' },
    { name: 'standar_takeout', tier: 'standar', sop: 'standar', cheapKopi: false, pakhokBond: 2, roaster: 0, takeout: true, menu: 'es_kopi_susu' },
    { name: 'hemat_ekonomis_pakhok_roaster', tier: 'ekonomis', sop: 'hemat', cheapKopi: false, pakhokBond: 5, roaster: 1, takeout: true, menu: 'kopi_susu_panas' },
    { name: 'signature_specialty_cheapkopi', tier: 'specialty', sop: 'signature', cheapKopi: true, pakhokBond: 4, roaster: 1, takeout: false, menu: 'kopi_gula_aren_botol' },
  ];
  for (const cfg of hppConfigs) {
    const st = makeBaseState(stateMod, gameDataMod, 'story');
    st.supplierTier = cfg.tier;
    st.policies.portionSop = cfg.sop;
    st.dayModifiers.cheapKopiToday = cfg.cheapKopi;
    st.bonds.pakhok = cfg.pakhokBond;
    st.installedUpgrades = cfg.roaster > 0 ? { mesin_roaster: cfg.roaster } : {};
    const menu = gameDataMod.MENUS.find((m) => m.id === cfg.menu);
    const unitCosts = {};
    for (const ing of gameDataMod.INGREDIENTS) {
      unitCosts[ing.id] = stateMod.getIngredientUnitCost(st, ing.id);
    }
    const usage = stateMod.getMenuIngredientUsage(st, menu, cfg.takeout);
    const hpp = stateMod.calculateMenuHPP(st, cfg.menu, cfg.takeout);
    const margin = Number(stateMod.calculateMenuMargin(st, cfg.menu, cfg.takeout).toFixed(4));
    hppCases.push({
      ...cfg,
      expected_unit_costs: unitCosts,
      expected_usage: usage,
      expected_hpp: hpp,
      expected_margin_pct: margin,
    });
  }
  scenarios.hpp_cases = hppCases;

  // =========================================================================
  // 2. Break-Even Point (BEP) including Branch Pro-Rata Rent & Endless Rent
  // =========================================================================
  const bepCases = [];
  {
    const st1 = makeBaseState(stateMod, gameDataMod, 'story');
    const b1 = stateMod.calculateBreakEvenAnalysis(st1);
    bepCases.push({
      name: 'story_day1_base',
      mode: 'story', day: 1, branches: [], loan_indices: [],
      expected: {
        base_opex: b1.baseOpex,
        furniture_upkeep: b1.furnitureUpkeep,
        payroll: b1.payroll,
        main_shop_rent_pro_rata: b1.mainShopRentProRata,
        branch_rent_pro_rata: b1.branchRentProRata,
        rent_pro_rata: b1.rentProRata,
        daily_interest: b1.dailyInterest,
        fixed_daily_cost: b1.fixedDailyCost,
        avg_price: b1.avgPrice,
        avg_contribution_margin: b1.avgContributionMargin,
        bep_units: b1.bepUnits,
        bep_revenue: b1.bepRevenue,
      },
    });
  }
  {
    const st2 = makeBaseState(stateMod, gameDataMod, 'sandbox');
    st2.day = 14;
    st2.branches = [
      { id: 'cabang_kampus', managerId: null, openedDay: 3 },
      { id: 'cabang_cbd', managerId: null, openedDay: 8 },
    ];
    stateMod.takeBankLoan(st2, gameDataMod.LOAN_PRODUCTS[0]);
    stateMod.takeBankLoan(st2, gameDataMod.LOAN_PRODUCTS[1]);
    const b2 = stateMod.calculateBreakEvenAnalysis(st2);
    bepCases.push({
      name: 'endless_day14_2branches_2loans',
      mode: 'sandbox', day: 14,
      branches: ['cabang_kampus', 'cabang_cbd'],
      loan_indices: [0, 1],
      expected: {
        base_opex: b2.baseOpex,
        furniture_upkeep: b2.furnitureUpkeep,
        payroll: b2.payroll,
        main_shop_rent_pro_rata: b2.mainShopRentProRata,
        branch_rent_pro_rata: b2.branchRentProRata,
        rent_pro_rata: b2.rentProRata,
        daily_interest: b2.dailyInterest,
        fixed_daily_cost: b2.fixedDailyCost,
        avg_price: b2.avgPrice,
        avg_contribution_margin: b2.avgContributionMargin,
        bep_units: b2.bepUnits,
        bep_revenue: b2.bepRevenue,
      },
    });
  }
  scenarios.bep_cases = bepCases;

  // =========================================================================
  // 3. Unified Cash Transactions, VIP Bonus Separation & Reconciled Waterfall
  // =========================================================================
  {
    const st = makeBaseState(stateMod, gameDataMod, 'story');
    st.kas = 3500000;
    st.dailyLedger = stateMod.createDailyLedger(st);
    const txSeq = [
      ['revenue', 420000, 'Penjualan Kopi'],
      ['tips', 35000, 'Tips Pelanggan'],
      ['vip_bonus', 180000, 'Bonus VIP Live: REZA ARAP'],
      ['minigame_bonus', 200000, 'Bonus Viral'],
      ['branch_net', 310000, 'Laba Cabang'],
      ['ba_task', 450000, 'Keputusan BA'],
      ['loan', 2000000, 'KUR Mikro'],
      ['loan', -500000, 'Cicilan Bank'],
      ['restock', -260000, 'Belanja Bahan'],
      ['furniture', -350000, 'Beli Meja'],
      ['branch_capex', -2200000, 'Buka Cabang'],
      ['rd', -450000, 'R&D Menu'],
      ['marketing', -350000, 'Brosur'],
      ['hr', -150000, 'Rekrut'],
      ['payroll', -95000, 'Gaji'],
      ['opex', -95000, 'OpEx'],
      ['rent', -500000, 'Sewa'],
      ['interest', -50000, 'Bunga'],
      ['illegal', -120000, 'Pungli'],
    ];
    for (const [cat, amt, note] of txSeq) {
      stateMod.recordCashTransaction(st, cat, amt, note);
    }
    const wf = dashboardMod.buildCashWaterfallSteps(st, st.dailyLedger);
    scenarios.waterfall_case = {
      start_kas: 3500000,
      transactions: txSeq,
      expected_end_kas: st.kas,
      expected_revenue: st.dailyLedger.revenue,
      expected_tips: st.dailyLedger.tips,
      expected_vip_bonus: st.dailyLedger.vipBonus,
      expected_steps: wf,
    };
  }

  // =========================================================================
  // 4. What-If Projection (Catalog-driven: EMPLOYEE_ROSTER_POOL, BRANCH_CATALOG, PERSONAS)
  // =========================================================================
  const whatIfCases = [];
  const wiInputs = [
    { name: 'story_base_plus10_1staff_1branch', mode: 'story', day: 2, kas: 4000000, brosur: 2, endorse: 0, jukir: false, priceDeltaPct: 10, addStaff: 1, addBranches: 1, todayServed: 45 },
    { name: 'story_minus10_0staff_0branch_jukir', mode: 'story', day: 4, kas: 3200000, brosur: 0, endorse: 3, jukir: true, priceDeltaPct: -10, addStaff: 0, addBranches: 0, todayServed: 62 },
    { name: 'endless_day10_plus5_2staff_2branch', mode: 'sandbox', day: 10, kas: 8500000, brosur: 1, endorse: 2, jukir: false, priceDeltaPct: 5, addStaff: 2, addBranches: 2, todayServed: 70 },
  ];
  for (const inp of wiInputs) {
    const st = makeBaseState(stateMod, gameDataMod, inp.mode);
    st.day = inp.day;
    st.kas = inp.kas;
    st.campaigns.brosur_kampus = inp.brosur;
    st.campaigns.endorse_ojol = inp.endorse;
    st.dayModifiers.jukirPenalty = inp.jukir;
    const res = dashboardMod.computeWhatIfProjection(st, {
      priceDeltaPct: inp.priceDeltaPct,
      addStaff: inp.addStaff,
      addBranches: inp.addBranches,
      todayServed: inp.todayServed,
    });
    whatIfCases.push({
      ...inp,
      expected: {
        weighted_sensitivity: Number(res.weightedSensitivity.toFixed(4)),
        base_vol: res.baseVol,
        proj_vol: res.projVol,
        base_daily_net: res.baseDailyNet,
        proj_daily_net: res.projDailyNet,
        base_end_kas: res.baseEndKas,
        proj_end_kas: res.projEndKas,
        rem_days: res.remDays,
        proj_fixed: res.projFixed,
        proj_bep: res.projBep,
        proj_avg_price: res.projAvgPrice,
        proj_cm: res.projCM,
        added_payroll: res.addedPayroll,
        staff_hire_capex: res.staffHireCapex,
        added_branch_daily_net: res.addedBranchDailyNet,
        added_branch_rent_prorata: res.addedBranchRentProRata,
        branch_open_capex: res.branchOpenCapex,
        total_upfront_capex: res.totalUpfrontCapex,
      },
    });
  }
  scenarios.what_if_cases = whatIfCases;

  // =========================================================================
  // 5. Multi-Branch Projections (Cabang 2..4 x Autopilot/Role-Fit x Weather)
  // =========================================================================
  const branchCases = [];
  const brConfigs = [
    { branch_id: 'cabang_kampus', manager_id: null, weather: 'hot', brosur: 2, endorse: 0 },
    { branch_id: 'cabang_kampus', manager_id: 'rina_kasir', weather: 'rain', brosur: 0, endorse: 0 },
    { branch_id: 'cabang_cbd', manager_id: 'joko_roaster', weather: 'normal', brosur: 0, endorse: 0 },
    { branch_id: 'cabang_cbd', manager_id: 'udin_logistik', weather: 'hot', brosur: 0, endorse: 0 },
    { branch_id: 'cabang_cloud', manager_id: 'dinda_pelayan', weather: 'rain', brosur: 0, endorse: 3 },
  ];
  for (const bc of brConfigs) {
    const st = makeBaseState(stateMod, gameDataMod, 'sandbox');
    st.sandboxWeather = bc.weather;
    st.campaigns.brosur_kampus = bc.brosur;
    st.campaigns.endorse_ojol = bc.endorse;
    if (bc.manager_id) {
      const tpl = gameDataMod.EMPLOYEE_ROSTER_POOL.find((e) => e.id === bc.manager_id);
      const emp = stateMod.normalizeEmployeeRecord({ ...tpl, stats: { ...tpl.stats }, assignedBranch: bc.branch_id });
      st.employees.push(emp);
    }
    const proj = stateMod.getBranchDailyProjection(st, { id: bc.branch_id, managerId: bc.manager_id });
    branchCases.push({
      ...bc,
      expected: {
        rev: proj.rev,
        cogs: proj.cogs,
        opex: proj.opex,
        net: proj.net,
        role_fit_label: proj.roleFitLabel,
      },
    });
  }
  scenarios.branch_cases = branchCases;

  // =========================================================================
  // 6. Bank Credit Limit, Per-Contract Interest & Avalanche Repay
  // =========================================================================
  {
    const stStory = makeBaseState(stateMod, gameDataMod, 'story');
    const storyLimitBase = stateMod.getLoanCreditLimit(stStory);
    stStory.bonds.ratna = 4;
    const storyLimitRatna = stateMod.getLoanCreditLimit(stStory);

    const stEnd = makeBaseState(stateMod, gameDataMod, 'sandbox');
    stEnd.branches = [{ id: 'cabang_kampus' }, { id: 'cabang_cbd' }];
    stEnd.bonds.ratna = 3;
    const endlessLimit2BrRatna = stateMod.getLoanCreditLimit(stEnd);

    // Take 2 loans with Ratna 20% interest discount (KUR Mikro 2.5%->2.0%, Kredit Ekspansi 3.0%->2.4%)
    const take1 = stateMod.takeBankLoan(stEnd, gameDataMod.LOAN_PRODUCTS[0]);
    const take2 = stateMod.takeBankLoan(stEnd, gameDataMod.LOAN_PRODUCTS[1]);
    const interestBefore = stateMod.getDailyBankInterest(stEnd);
    const repay = stateMod.repayBankLoan(stEnd, 2000000);
    const interestAfter = stateMod.getDailyBankInterest(stEnd);

    scenarios.bank_case = {
      expected_story_limit_base: storyLimitBase,
      expected_story_limit_ratna: storyLimitRatna,
      expected_endless_limit_2br_ratna: endlessLimit2BrRatna,
      expected_rate_kur_ratna: take1.contract.dailyInterestRate,
      expected_rate_ekspansi_ratna: take2.contract.dailyInterestRate,
      expected_interest_before: interestBefore,
      expected_repay_paid: repay.paid,
      expected_debt_after: stateMod.getTotalBankDebt(stEnd),
      expected_interest_after: interestAfter,
      expected_remaining_by_product: stEnd.bankLoans.map((l) => ({ product_id: l.productId, remaining: l.remaining })),
    };
  }

  // =========================================================================
  // 7. HR Team Stats, Stamina/Morale Condition Factor & 5 Bond Perks
  // =========================================================================
  {
    const stSolo = makeBaseState(stateMod, gameDataMod, 'story');
    stSolo.employees = [];
    const soloStats = stateMod.getTeamStats(stSolo);

    const stTeam = makeBaseState(stateMod, gameDataMod, 'story');
    stTeam.bonds.kaksiti = 5;
    stTeam.employees = [
      stateMod.normalizeEmployeeRecord({ ...gameDataMod.EMPLOYEE_ROSTER_POOL[0], currentStamina: 45, morale: 50 }), // kaksiti fatigued
      stateMod.normalizeEmployeeRecord({ ...gameDataMod.EMPLOYEE_ROSTER_POOL[2], currentStamina: 95, morale: 92 }), // rina_kasir peak
      stateMod.normalizeEmployeeRecord({ ...gameDataMod.EMPLOYEE_ROSTER_POOL[5], currentStamina: 80, morale: 85 }), // udin_logistik
      stateMod.normalizeEmployeeRecord({ ...gameDataMod.EMPLOYEE_ROSTER_POOL[6], currentStamina: 90, morale: 88 }), // cici_mei manajer
    ];
    const teamStats = stateMod.getTeamStats(stTeam);

    const stBonds = makeBaseState(stateMod, gameDataMod, 'story');
    stBonds.bonds = { pakhok: 4, kaksiti: 4, engkong: 4, ratna: 3, bryan: 2 };
    const bondFx = stateMod.getBondEffects(stBonds);

    scenarios.hr_and_bonds_case = {
      expected_solo_speed_mult: Number(soloStats.speedMult.toFixed(4)),
      expected_team: {
        speed_mult: Number(teamStats.speedMult.toFixed(4)),
        quality_bonus: teamStats.qualityBonus,
        service_bonus: teamStats.serviceBonus,
        waste_reduction: Number(teamStats.wasteReduction.toFixed(4)),
        drink_speed_bonus: Number(teamStats.drinkSpeedBonus.toFixed(4)),
        patience_bonus_pct: Number(teamStats.patienceBonusPct.toFixed(4)),
        stamina_drain_reduction: Number(teamStats.staminaDrainReduction.toFixed(4)),
        morale_decay_reduction: Number(teamStats.moraleDecayReduction.toFixed(4)),
      },
      expected_bonds: {
        unlocked_count: bondFx.unlockedCount,
        ingredient_cost_discount: bondFx.ingredientCostDiscount,
        morale_decay_reduction: bondFx.moraleDecayReduction,
        team_speed_bonus: bondFx.teamSpeedBonus,
        crisis_penalty_reduction: bondFx.crisisPenaltyReduction,
        engkong_tip_bonus: bondFx.engkongTipBonus,
        general_tip_bonus: bondFx.generalTipBonus,
        loan_interest_discount: bondFx.loanInterestDiscount,
        loan_credit_limit_bonus: bondFx.loanCreditLimitBonus,
        rival_cross_traffic_bonus: bondFx.rivalCrossTrafficBonus,
        has_market_intel: bondFx.hasMarketIntel,
      },
    };
  }

  // =========================================================================
  // 8. All 11 Endings Matrix + Net-Cash Debt Anti-Exploit
  // =========================================================================
  const endingSpecs = [
    { name: 'ending_1_heritage', kas: 6000000, debt: 0, percaya: 8, data: 6, duel: true, jukir: true, ormas: true, audit: true, flags: {} },
    { name: 'ending_2_cloud', kas: 6000000, debt: 0, percaya: 4, data: 8, duel: true, jukir: true, ormas: true, audit: true, flags: {} },
    { name: 'ending_3_communal', kas: 5200000, debt: 0, percaya: 10, data: 3, duel: true, jukir: true, ormas: true, audit: true, flags: {} },
    { name: 'ending_4_tycoon', kas: 8500000, debt: 0, percaya: -4, data: 4, duel: true, jukir: true, ormas: true, audit: true, flags: {} },
    { name: 'ending_5_upeti', kas: 5600000, debt: 0, percaya: 1, data: 3, duel: true, jukir: false, ormas: false, audit: true, flags: { ormasCompromised: true } },
    { name: 'ending_6_franchise', kas: 6500000, debt: 0, percaya: 7, data: 8, duel: true, jukir: true, ormas: true, audit: true, flags: { franchiseLoanTaken: true } },
    { name: 'ending_7_cart', kas: 2500000, debt: 0, percaya: 8, data: 6, duel: true, jukir: true, ormas: true, audit: true, flags: {} },
    { name: 'ending_8_restructure', kas: 3600000, debt: 0, percaya: 5, data: 5, duel: true, jukir: true, ormas: true, audit: true, flags: {} },
    { name: 'ending_9_exodus_debt_anti_exploit', kas: 5800000, debt: 3500000, percaya: 2, data: 2, duel: true, jukir: true, ormas: true, audit: true, flags: {} },
    { name: 'ending_10_bryan_takeover', kas: 6000000, debt: 0, percaya: 8, data: 8, duel: false, jukir: true, ormas: true, audit: true, flags: {} },
    { name: 'ending_11_red_seal_debt_anti_exploit', kas: 5500000, debt: 1000000, percaya: 1, data: 1, duel: false, jukir: false, ormas: false, audit: false, flags: {} },
  ];
  scenarios.ending_cases = endingSpecs.map((spec) => {
    const st = makeBaseState(stateMod, gameDataMod, 'story');
    st.kas = spec.kas;
    st.bankDebt = spec.debt;
    st.bankLoans = spec.debt > 0 ? [{ id: 'l1', remaining: spec.debt, dailyInterestRate: 0.025, takenDay: 1 }] : [];
    st.percaya = spec.percaya;
    st.data = spec.data;
    st.minigameResults = { day7_duel: spec.duel, day2_jukir: spec.jukir, day3_ormas: spec.ormas, day6_audit: spec.audit };
    st.flags = { ...spec.flags };
    const ev = endingsMod.evaluateEnding(st);
    return { ...spec, expected_ending_id: ev.id };
  });

  // =========================================================================
  // 9. Endless Weekly Rent & Endless Score/Ranks
  // =========================================================================
  const rentChecks = [7, 14, 21, 28].map((d) => ({ day: d, expected_rent: stateMod.getEndlessWeeklyRent(d) }));
  const scoreCases = [];
  const scoreInputs = [
    { name: 'rank_d', day: 1, served: 5, profit: 0, mgWins: 0, branches: 0, percaya: 2, data: 1 },
    { name: 'rank_b', day: 6, served: 45, profit: 1500000, mgWins: 1, branches: 0, percaya: 6, data: 4 },
    { name: 'rank_s', day: 18, served: 120, profit: 6000000, mgWins: 4, branches: 2, percaya: 8, data: 6 },
    { name: 'rank_s_plus', day: 30, served: 260, profit: 12000000, mgWins: 8, branches: 3, percaya: 10, data: 8 },
  ];
  for (const si of scoreInputs) {
    const st = makeBaseState(stateMod, gameDataMod, 'sandbox');
    st.day = si.day;
    st.percaya = si.percaya;
    st.data = si.data;
    st.endlessMinigamesWon = si.mgWins;
    st.endlessMinigamesPlayed = si.mgWins;
    st.branches = Array.from({ length: si.branches }, (_, i) => ({ id: gameDataMod.BRANCH_CATALOG[i].id }));
    st.history = [{ day: 1, servedCount: si.served, revenue: si.profit, tips: 0, branchNetProfit: 0, cogs: 0, opex: 0, payroll: 0, rentPaid: 0, interestPaid: 0, illegalSurcharges: 0 }];
    st.dailyLedger = null;
    const sc = stateMod.computeEndlessScore(st);
    scoreCases.push({
      ...si,
      expected_total: sc.total,
      expected_rank: sc.rank,
      expected_rank_title: sc.rankTitle,
    });
  }
  scenarios.endless_cases = { rent_checks: rentChecks, score_cases: scoreCases };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(scenarios, null, 2) + '\n', 'utf8');
  console.log(`[PARITY FIXTURES OK] Wrote ${OUT_PATH}`);
  console.log(`  HPP cases: ${hppCases.length}, BEP cases: ${bepCases.length}, What-If: ${whatIfCases.length}, Branches: ${branchCases.length}, Endings: ${scenarios.ending_cases.length}, Endless scores: ${scoreCases.length}`);
}

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
