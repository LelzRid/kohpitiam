#!/usr/bin/env node
/**
 * KOHPITIAM — Core Automated Test Suite (Zero External Dependencies)
 * Usage (from kohpitiam/): node tests/run_core_tests.mjs
 *
 * Verifies:
 *  1. Balance config & UI briefing text synchronization
 *  2. Menu HPP & portionSop physical stock synchronization
 *  3. Break-Even Point (BEP), branch pro-rata rent & per-contract bank loans
 *  4. Unified cash transaction layer, VIP bonus isolation, Waterfall & What-If
 *  5. All 11 Endings reachability, net-cash anti-exploit & negative percaya path
 *  6. Save schemaVersion migration & anti-save-scum phase snapshots
 *  7. Static codebase invariants (single kas mutator, zero dead code, zero dup targets)
 *  8. Live Python SQLite server (/api/health, /api/scores validation & DB protection)
 */

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// Minimal browser-like globals for importing ES modules cleanly in Node
const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => memStorage.set(k, String(v)),
  removeItem: (k) => memStorage.delete(k),
  clear: () => memStorage.clear()
};
globalThis.Image = class {
  set src(v) {
    this._src = v;
  }
  addEventListener() {}
  removeEventListener() {}
};
function createCanvasCtxMock() {
  const noop = () => {};
  return new Proxy({}, {
    get: (_t, prop) => {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return () => ({ addColorStop: noop });
      }
      if (prop === 'measureText') {
        return () => ({ width: 40 });
      }
      return noop;
    }
  });
}
globalThis.document = {
  getElementById: () => null,
  querySelector: () => null,
  body: null,
  createElement: (tag = 'div') => createMiniNode(tag)
};
globalThis.window = { ...globalThis, confirm: () => true, addEventListener: () => {}, removeEventListener: () => {} };
if (!globalThis.performance) globalThis.performance = { now: () => Date.now() };
if (!globalThis.requestAnimationFrame) globalThis.requestAnimationFrame = () => 1;
if (!globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame = () => {};

const importRel = (relPath) => import(pathToFileURL(path.join(ROOT_DIR, relPath)).href);

const cfg = await importRel('js/config/balanceConfig.js');
const layout = await importRel('js/config/layoutConfig.js');
const gd = await importRel('js/data/gameData.js');
const st = await importRel('js/engine/state.js');
const ed = await importRel('js/data/endings.js');
const { OperationalSimulation } = await importRel('js/engine/simulation.js');
const { SoundEngine, TRACK_AUDIO_FILES, sfx } = await importRel('js/engine/audio.js');
const atlas = await importRel('js/render/pixelArtAtlas.js');
const sprites = await importRel('js/render/spriteSheetEngine.js');
const cinema = await importRel('js/render/cinemaDirector.js');
const kopitiam = await importRel('js/render/kopitiamCanvas.js');
const { renderKopitiamScene } = kopitiam;
const mgKit = await importRel('js/render/minigameVisualKit.js');
const mgShared = await importRel('js/ui/minigames/shared.js');
const db = await importRel('js/ui/dashboard.js');
const tutSpot = await importRel('js/ui/tutorialSpotlight.js');
const tutScripts = await importRel('js/data/tutorialScripts.js');
const mg = await importRel('js/ui/minigames/index.js');
const prep = await importRel('js/ui/prep/index.js');
const glossary = await importRel('js/ui/baGlossary.js');
const jm = await importRel('js/ui/journalModal.js');
const cs = await importRel('js/ui/cutsceneEngine.js');
const mgCs = await importRel('js/ui/minigameCutscenes.js');
const mgScripts = await importRel('js/data/minigameCutsceneScripts.js');
const scr = await importRel('js/ui/screens.js');

const suites = [];
function suite(name, fn) {
  suites.push({ name, fn });
}

// ============================================================
// SUITE 1: Balance Config & Briefing Text Synchronization
// ============================================================
suite('Config & Dynamic Briefing Sync', () => {
  assert.equal(gd.BANK_TARGET_KAS, cfg.ECONOMY_BALANCE.storyCashTarget);
  assert.equal(cfg.getCashGaugeTarget('story'), 5000000);
  assert.equal(cfg.getCashGaugeTarget('sandbox'), 10000000);

  for (const d of gd.DAYS_CONFIG) {
    assert.ok(d.alertText && !d.alertText.includes('undefined') && !d.alertText.includes('NaN'));
    if (d.baTask) {
      for (const opt of d.baTask.options) {
        for (const f of ['title', 'desc', 'impact']) {
          assert.ok(opt[f] && !opt[f].includes('undefined') && !opt[f].includes('NaN'));
        }
      }
    }
  }
  assert.ok(gd.DAYS_CONFIG[0].baTask.options[0].impact.includes('Waste -28%'));
  assert.ok(gd.DAYS_CONFIG[1].alertText.includes('target 8 tepokan dalam 35 detik'));

  // Live timer mutation propagates immediately to DAYS_CONFIG & Cutscene Engine
  const origD3 = cfg.MINIGAME_BALANCE.day3_ormas.durationSec;
  cfg.MINIGAME_BALANCE.day3_ormas.durationSec = 57;
  try {
    assert.ok(gd.DAYS_CONFIG[2].alertText.includes('57 detik'));
    const reply = cs.getCutsceneScript(3, 'story').lines.find((l) => l.choices).choices[0].reply.text;
    assert.ok(reply.includes('57 detik'));
  } finally {
    cfg.MINIGAME_BALANCE.day3_ormas.durationSec = origD3;
  }

  for (const m of mg.ENDLESS_MINIGAME_POOL) {
    assert.ok(m.desc && !m.desc.includes('undefined') && !m.desc.includes('NaN'));
    assert.equal(typeof mg.MINIGAME_REGISTRY[m.id], 'function', `Missing registry entry for endless pool id: ${m.id}`);
  }
  assert.equal(Object.keys(mg.MINIGAME_REGISTRY).length, 12, 'MINIGAME_REGISTRY must contain all 12 minigames');
  assert.equal(typeof mg.launchMinigame, 'function');
  assert.equal(typeof mg.rollEndlessMinigame, 'function');
  for (const d of gd.DAYS_CONFIG) {
    if (d.minigameId) {
      assert.equal(typeof mg.MINIGAME_REGISTRY[d.minigameId], 'function', `Missing registry entry for story id: ${d.minigameId}`);
    }
  }
  assert.equal(typeof mg.MINIGAME_REGISTRY.day7_duel, 'function');
});

// ============================================================
// SUITE 2: HPP & portionSop Physical Stock Sync
// ============================================================
suite('HPP & portionSop Stock Sync', () => {
  const kopisusu = gd.MENUS.find((m) => m.id === 'es_kopi_susu');
  for (const sopId of ['hemat', 'standar', 'signature']) {
    for (const isTakeOut of [false, true]) {
      const s = st.createInitialState('story');
      s.policies.portionSop = sopId;
      s.dailyLedger = st.createDailyLedger(s);
      const before = { ...s.stock };
      const sim = new OperationalSimulation(s, {});
      assert.equal(sim.hasStockForMenu(kopisusu, isTakeOut), true);
      sim.consumeStockForMenu(kopisusu, isTakeOut);

      let physicalCost = 0;
      for (const ing of gd.INGREDIENTS) {
        const used = Math.round((before[ing.id] - s.stock[ing.id]) * 100) / 100;
        if (used > 0) physicalCost += used * st.getIngredientUnitCost(s, ing.id);
      }
      assert.equal(Math.round(physicalCost), st.calculateMenuHPP(s, kopisusu.id, isTakeOut));
    }
  }

  // Exact boundary precision under hemat (0.9) and signature (1.1)
  const sHemat = st.createInitialState('story');
  sHemat.policies.portionSop = 'hemat';
  sHemat.stock = {
    kopi: kopisusu.recipe.kopi * 9,
    susu: kopisusu.recipe.susu * 9,
    esgula: kopisusu.recipe.esgula * 9,
    roti: 0,
    telur: 0,
    cup: 10
  };
  const simH = new OperationalSimulation(sHemat, {});
  for (let i = 0; i < 10; i++) {
    assert.equal(simH.hasStockForMenu(kopisusu, true), true);
    simH.consumeStockForMenu(kopisusu, true);
  }
  assert.equal(sHemat.stock.kopi, 0);
  assert.equal(sHemat.stock.cup, 0);
  assert.equal(simH.hasStockForMenu(kopisusu, true), false);
});

// ============================================================
// SUITE 3: BEP, Branch Pro-Rata Rent & Per-Contract Bank Loans
// ============================================================
suite('BEP, Branch Pro-Rata Rent & Per-Contract Bank Loans', () => {
  const b0 = gd.BRANCH_CATALOG[0];
  const sBep = st.createInitialState('story');
  const bep0 = st.calculateBreakEvenAnalysis(sBep);
  assert.equal(bep0.rentProRata, 0);

  sBep.branches.push({ id: b0.id, openedDay: 1 });
  const bep1 = st.calculateBreakEvenAnalysis(sBep);
  const expBranchRent = Math.round(b0.weeklyRent / 7);
  assert.equal(bep1.branchRentProRata, expBranchRent);
  assert.equal(bep1.fixedDailyCost - bep0.fixedDailyCost, expBranchRent);

  // Per-contract interest & credit limit enforcement
  const kur = gd.LOAN_PRODUCTS.find((l) => l.id === 'kur_mikro');
  const eksp = gd.LOAN_PRODUCTS.find((l) => l.id === 'kredit_ekspansi');

  const sStory = st.createInitialState('story');
  sStory.dailyLedger = st.createDailyLedger(sStory);
  assert.equal(st.takeBankLoan(sStory, kur).ok, true);
  assert.equal(st.takeBankLoan(sStory, kur).ok, true);
  assert.equal(st.takeBankLoan(sStory, kur).ok, false, 'Must reject loan exceeding Story 4.5M cap');

  const sEnd = st.createInitialState('sandbox');
  sEnd.dailyLedger = st.createDailyLedger(sEnd);
  assert.equal(st.takeBankLoan(sEnd, eksp).ok, true); // 4.5M @ 3.0%
  assert.equal(st.takeBankLoan(sEnd, kur).ok, true);  // 2.0M @ 2.5%
  assert.equal(st.getDailyBankInterest(sEnd), 135000 + 50000);
  assert.equal(st.repayBankLoan(sEnd, 500000).ok, true);
  assert.equal(st.getDailyBankInterest(sEnd), 120000 + 50000, 'Avalanche repayment reduces 3.0% contract first');
});

// ============================================================
// SUITE 4: Unified Cash Ledger, VIP Isolation, Waterfall & What-If
// ============================================================
suite('Cash Ledger, VIP Isolation, Waterfall & What-If', () => {
  const s = st.createInitialState('sandbox');
  s.day = 7;
  s.kas = 6000000;
  s.dailyLedger = st.createDailyLedger(s);
  s.branches = [{ id: gd.BRANCH_CATALOG[0].id, openedDay: 1 }];
  s.dayModifiers = { jukirPenalty: true };

  st.recordCashTransaction(s, 'ba_task', 450000, 'BA Task');
  st.recordCashTransaction(s, 'loan', 2000000, 'Pinjaman');
  st.recordCashTransaction(s, 'loan', -500000, 'Cicilan');
  st.recordCashTransaction(s, 'restock', -250000, 'Belanja');
  st.recordCashTransaction(s, 'furniture', -350000, 'Meja');
  st.recordCashTransaction(s, 'furniture', 245000, 'Jual Meja');
  st.recordCashTransaction(s, 'branch_capex', -2200000, 'Buka Cabang');
  st.recordCashTransaction(s, 'rd', -450000, 'R&D');
  st.recordCashTransaction(s, 'marketing', -350000, 'Brosur');
  st.recordCashTransaction(s, 'hr', -150000, 'HR');
  st.recordCashTransaction(s, 'revenue', 600000, 'Penjualan');
  st.recordCashTransaction(s, 'tips', 30000, 'Tips');
  st.recordCashTransaction(s, 'vip_bonus', 180000, 'VIP');
  st.recordCashTransaction(s, 'minigame_bonus', 200000, 'Viral');
  st.recordCashTransaction(s, 'illegal', -400000, 'Blackout');
  st.applyEndOfDayClosing(s);

  const delta = s.kas - s.dailyLedger.kasStart;
  const txSum = s.dailyLedger.cashTransactions.reduce((a, b) => a + b.amount, 0);
  const steps = db.buildCashWaterfallSteps(s, s.dailyLedger);
  const wfCompSum = steps.slice(0, -1).reduce((a, b) => a + b.val, 0);

  assert.equal(txSum, delta);
  assert.equal(steps[steps.length - 1].val, delta);
  assert.equal(wfCompSum, delta, 'Waterfall components must reconcile 100% with actual cash delta');

  // VIP bonus isolation from HPP% & Labor Cost%
  const sVip = st.createInitialState('story');
  sVip.dailyLedger = st.createDailyLedger(sVip);
  sVip.dailyLedger.revenue = 100000;
  sVip.dailyLedger.cogs = 30000;
  sVip.dailyLedger.payroll = 20000;
  sVip.dailyLedger.vipBonus = 500000;
  const an = st.getCumulativeAnalytics(sVip);
  assert.equal(an.avgHppRatio, 30);
  assert.equal(an.avgGrossMargin, 70);
  assert.equal(an.laborCostRatio, 20);
  assert.equal(an.totalVipBonus, 500000);

  // What-If engine baseline & real catalogs
  const sw = st.createInitialState('story');
  const w0 = db.computeWhatIfProjection(sw, { priceDeltaPct: 0, addStaff: 0, addBranches: 0 });
  assert.equal(w0.projDailyNet, w0.baseDailyNet);
  assert.equal(w0.projEndKas, w0.baseEndKas);

  const wBr = db.computeWhatIfProjection(sw, { priceDeltaPct: 0, addStaff: 0, addBranches: 1 });
  assert.equal(wBr.branchOpenCapex, gd.BRANCH_CATALOG[0].openCost);
  assert.equal(wBr.addedBranchRentProRata, Math.round(gd.BRANCH_CATALOG[0].weeklyRent / 7));
});

// ============================================================
// SUITE 5: All 11 Endings, Anti-Exploit Debt & Negative Percaya
// ============================================================
suite('All 11 Endings, Net-Cash Anti-Exploit & Negative Percaya', () => {
  const mkEnd = (o) => ({
    kas: 5000000,
    bankDebt: 0,
    bankLoans: [],
    percaya: 6,
    data: 5,
    minigameResults: { day7_duel: true, day2_jukir: true, day3_ormas: true, day6_audit: true },
    flags: {},
    ...o
  });

  // Debt cannot buy True Good Ending
  const borrowed = ed.evaluateEnding(
    mkEnd({ kas: 6000000, bankDebt: 2000000, bankLoans: [{ remaining: 2000000 }], percaya: 9, data: 8 })
  );
  assert.equal(borrowed.id, 7);

  // All 11 Endings reachable
  assert.equal(ed.evaluateEnding(mkEnd({ kas: 6000000, percaya: 6, data: 4 })).id, 1);
  assert.equal(ed.evaluateEnding(mkEnd({ kas: 6000000, percaya: 4, data: 7 })).id, 2);
  assert.equal(ed.evaluateEnding(mkEnd({ kas: 5200000, percaya: 9, data: 5 })).id, 3);
  assert.equal(ed.evaluateEnding(mkEnd({ kas: 8500000, percaya: -3, data: 5 })).id, 4);
  assert.equal(
    ed.evaluateEnding(
      mkEnd({ kas: 5500000, percaya: 2, minigameResults: { day7_duel: true, day2_jukir: false, day3_ormas: false } })
    ).id,
    5
  );
  assert.equal(ed.evaluateEnding(mkEnd({ kas: 6500000, percaya: 5, data: 7, flags: { tookFranchiseLoan: true } })).id, 6);
  assert.equal(ed.evaluateEnding(mkEnd({ kas: 4000000, percaya: 7, data: 5 })).id, 7);
  assert.equal(ed.evaluateEnding(mkEnd({ kas: 3000000, percaya: 5, data: 2 })).id, 8);
  assert.equal(ed.evaluateEnding(mkEnd({ kas: 2000000, percaya: 2, data: 2 })).id, 9);
  assert.equal(ed.evaluateEnding(mkEnd({ kas: 5000000, minigameResults: { day7_duel: false } })).id, 10);
  assert.equal(ed.evaluateEnding(mkEnd({ kas: 4999999, minigameResults: { day7_duel: false } })).id, 11);

  for (let i = 1; i <= 11; i++) {
    assert.ok(ed.ENDINGS[i].conditionText.includes('Kas Bersih'));
  }

  // Negative percaya in VIP failCustomer
  const sNeg = st.createInitialState('story');
  sNeg.dailyLedger = st.createDailyLedger(sNeg);
  sNeg.percaya = -2;
  const sim = new OperationalSimulation(sNeg, { onLog: () => {}, onUpdateHud: () => {} });
  sim.failCustomer(
    {
      id: 'vip1',
      isVip: true,
      x: 200,
      y: 200,
      state: 'queue',
      queueSlot: 0,
      tableIdx: -1,
      vipData: { shortName: 'VIP', failLog: 'fail' },
      persona: { name: 'VIP' },
      menu: { name: 'Kopi' }
    },
    'fail',
    'angry'
  );
  assert.equal(sNeg.percaya, -3);
});

// ============================================================
// SUITE 6: Save Migration (schemaVersion) & Anti-Save-Scum
// ============================================================
suite('Legacy Save Migration & Anti-Save-Scum Snapshots', () => {
  localStorage.clear();
  const legacy = {
    mode: 'story',
    day: 4,
    kas: 2800000,
    percaya: 6,
    data: 3,
    stock: { kopi: 7 },
    placedFurniture: [
      { uid: 'f1', itemId: 'meja_marmer', col: 1, row: 0 },
      { uid: 'f2', itemId: 'ketel_pro', col: 2, row: 0 }
    ],
    bankDebt: 2000000,
    bankInterestRate: 0.03,
    employees: [
      { id: 'udin_logistik', name: 'Bang Udin', role: 'Staf Gudang & Kebersihan', dailyWage: 70000, stats: { speed: 65, quality: 70, service: 74, stamina: 94 } }
    ]
  };
  localStorage.setItem('kohpitiam_save_v2', JSON.stringify(legacy));
  const loaded = st.loadGame();
  assert.equal(loaded.schemaVersion, st.SAVE_SCHEMA_VERSION);
  assert.equal(loaded.bankLoans.length, 1);
  assert.equal(loaded.bankLoans[0].remaining, 2000000);
  assert.equal(loaded.installedUpgrades.ketel_pro, 1);
  assert.equal(loaded.placedFurniture.length, 1);
  assert.deepEqual(loaded.visitedVips, []);
  assert.equal(loaded.hrTrainCountToday, 0);
  assert.equal(loaded.employees[0].roleType, 'logistik', 'Legacy employee must backfill roleType');
  assert.equal(loaded.employees[0].currentStamina, 100);
  assert.equal(loaded.employees[0].restingToday, false);
  assert.equal(loaded.dashboardTutorialDone, true, 'Legacy save at Day 4 should skip Day 1 dashboard tutorial');
  assert.deepEqual(loaded.tutorialProgress, {
    prep_task: true,
    prep_market: true,
    prep_pricing: true,
    prep_strategy: true,
    prep_interior: true,
    prep_hr: true,
    prep_empire: true,
    ops_phase: true,
    dashboard: true
  }, 'Legacy save at Day 4 must backfill all tutorialProgress keys to true');

  // Legacy v4 save at Day 1 with empty history should keep all Day 1 tutorials active
  const legacyDay1 = {
    schemaVersion: 4,
    mode: 'story',
    day: 1,
    kas: 3100000,
    history: []
  };
  localStorage.setItem('kohpitiam_save_v2', JSON.stringify(legacyDay1));
  const loadedD1 = st.loadGame();
  assert.equal(loadedD1.schemaVersion, st.SAVE_SCHEMA_VERSION);
  assert.equal(loadedD1.dashboardTutorialDone, false, 'Legacy Day 1 save with empty history should show dashboard tutorial');
  assert.equal(loadedD1.tutorialAutoDisabled, false);
  assert.deepEqual(loadedD1.tutorialProgress, {
    prep_task: false,
    prep_market: false,
    prep_pricing: false,
    prep_strategy: false,
    prep_interior: false,
    prep_hr: false,
    prep_empire: false,
    ops_phase: false,
    dashboard: false
  });

  // Explicit dashboardTutorialDone: false on Day 3 (schema v5) is preserved into tutorialProgress.dashboard while other tours default true
  const explicitReplay = {
    schemaVersion: 5,
    mode: 'story',
    day: 3,
    kas: 3200000,
    dashboardTutorialDone: false
  };
  localStorage.setItem('kohpitiam_save_v2', JSON.stringify(explicitReplay));
  const loadedReplay = st.loadGame();
  assert.equal(loadedReplay.dashboardTutorialDone, false, 'Explicit dashboardTutorialDone boolean must be preserved');
  assert.equal(loadedReplay.tutorialProgress.dashboard, false);
  assert.equal(loadedReplay.tutorialProgress.prep_task, true);
  assert.equal(loadedReplay.tutorialProgress.prep_market, true);
  assert.equal(loadedReplay.tutorialProgress.prep_pricing, true);
  assert.equal(loadedReplay.tutorialProgress.prep_strategy, true);
  assert.equal(loadedReplay.tutorialProgress.prep_interior, true);
  assert.equal(loadedReplay.tutorialProgress.prep_hr, true);
  assert.equal(loadedReplay.tutorialProgress.prep_empire, true);
  assert.equal(loadedReplay.tutorialProgress.ops_phase, true);

  // Mid-ops quit rolls back mid-shift profits
  const sOps = st.createInitialState('story');
  sOps.phase = 'prep';
  sOps.dailyLedger = st.createDailyLedger(sOps);
  sOps.preOpsSnapshot = st.createPhaseSnapshot(sOps);
  sOps.phase = 'ops';
  st.recordCashTransaction(sOps, 'revenue', 350000, 'Mid-shift');
  const prepared = st.prepareStateForSave(sOps);
  assert.equal(prepared.kas, 3100000);
  assert.equal(prepared.phase, 'ops');
});

// ============================================================
// SUITE 7: Static Codebase Invariants
// ============================================================
suite('Static Codebase Invariants', () => {
  const jsFiles = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile() && ent.name.endsWith('.js')) jsFiles.push(full);
    }
  };
  walk(path.join(ROOT_DIR, 'js'));
  assert.ok(jsFiles.length >= 23);

  let kasAssignments = 0;
  for (const file of jsFiles) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/\bdrawEndingScene\b|\bWEEKLY_RENT_SANDBOX\b/.test(content), false, `Dead code found in ${file}`);
    assert.equal(/ui\/minigames\.js|ui\/prepPhase\.js/.test(content), false, `Stale monolithic import in ${file}`);
    const matches = content.match(/\.kas\s*[+\-]?=/g) || [];
    kasAssignments += matches.length;
    if (!file.endsWith('balanceConfig.js')) {
      assert.equal(/\b(15000000|10000000|5000000)\b/.test(content), false, `Duplicate target literal in ${file}`);
    }
  }
  assert.equal(kasAssignments, 1, 'state.kas assignment must only exist inside recordCashTransaction');
});

// ============================================================
// SUITE 8: Prep Phase Modular Tabs & Partial DOM Updates
// ============================================================
const VOID_TAGS = new Set(['img', 'input', 'br', 'hr', 'line', 'polyline', 'circle', 'rect']);

function parseMiniAttrs(raw) {
  const attrs = {};
  const attrRe = /([a-zA-Z0-9_-]+)(?:\s*=\s*"([^"]*)")?/g;
  let m;
  while ((m = attrRe.exec(raw)) !== null) {
    attrs[m[1]] = m[2] !== undefined ? m[2] : '';
  }
  return attrs;
}

function parseMiniHtml(html) {
  const rootChildren = [];
  const stack = [{ children: rootChildren, textContent: '' }];
  const tagRe = /<(\/)?([a-zA-Z0-9]+)([^>]*)>/g;
  let lastIdx = 0;
  let m;
  while ((m = tagRe.exec(html)) !== null) {
    if (m.index > lastIdx) {
      const txt = html.slice(lastIdx, m.index).replace(/\s+/g, ' ');
      if (txt.trim()) {
        for (let s = 1; s < stack.length; s++) {
          stack[s].textContent = (stack[s].textContent ? `${stack[s].textContent} ` : '') + txt.trim();
        }
      }
    }
    lastIdx = tagRe.lastIndex;
    const isClose = Boolean(m[1]);
    const tag = m[2].toLowerCase();
    const rest = m[3] || '';
    if (isClose) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const selfClosing = rest.trimEnd().endsWith('/') || VOID_TAGS.has(tag);
    const node = createMiniNode(tag, parseMiniAttrs(rest.replace(/\/$/, '')));
    stack[stack.length - 1].children.push(node);
    if (!selfClosing) stack.push(node);
  }
  return rootChildren;
}

function matchesMiniSel(el, sel) {
  if (sel.startsWith('#')) return el.id === sel.slice(1);
  if (sel.startsWith('.')) return el.classList.contains(sel.slice(1));
  const attrMatch = sel.match(/^([a-z0-9]*)?\[data-([a-z0-9-]+)(?:="([^"]*)")?\]$/i);
  if (attrMatch) {
    const [, tag, rawKey, val] = attrMatch;
    if (tag && el.tagName !== tag.toUpperCase()) return false;
    const camel = rawKey.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    if (!(camel in el.dataset)) return false;
    return val === undefined ? true : el.dataset[camel] === val;
  }
  return el.tagName === sel.toUpperCase();
}

function createMiniNode(tag = 'div', attrs = {}) {
  const classes = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
  const dataset = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('data-')) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      dataset[camel] = v;
    }
  }
  const attrMap = { ...attrs };
  return {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    width: Number(attrs.width) || 0,
    height: Number(attrs.height) || 0,
    dataset,
    disabled: 'disabled' in attrs,
    open: 'open' in attrs,
    hasAttribute: (k) => k in attrMap,
    getAttribute: (k) => (k in attrMap ? attrMap[k] : null),
    setAttribute: (k, v) => {
      attrMap[k] = String(v);
      if (k === 'id') this && (this.id = String(v));
      if (k.startsWith('data-')) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        dataset[camel] = String(v);
      }
    },
    value: attrs.value ?? '',
    style: {},
    textContent: '',
    children: [],
    _innerHTMLWrites: 0,
    classList: {
      add: (...cs) => cs.forEach((c) => classes.add(c)),
      remove: (...cs) => cs.forEach((c) => classes.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) classes.has(c) ? classes.delete(c) : classes.add(c);
        else if (force) classes.add(c);
        else classes.delete(c);
      },
      contains: (c) => classes.has(c)
    },
    get className() {
      return [...classes].join(' ');
    },
    set className(val) {
      classes.clear();
      String(val || '').split(/\s+/).filter(Boolean).forEach((c) => classes.add(c));
    },
    getContext: () => createCanvasCtxMock(),
    toDataURL: () => 'data:image/png;base64,',
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 580 }),
    addEventListener: () => {},
    removeEventListener: () => {},
    appendChild(child) {
      if (child) {
        child.parentNode = this;
        this.children.push(child);
      }
      return child;
    },
    removeChild(child) {
      this.children = this.children.filter((c) => c !== child);
      return child;
    },
    remove() {
      if (this.parentNode && typeof this.parentNode.removeChild === 'function') {
        this.parentNode.removeChild(this);
      }
    },
    get innerHTML() {
      return this._html || '';
    },
    set innerHTML(html) {
      this._innerHTMLWrites += 1;
      this._html = String(html || '');
      this.children = parseMiniHtml(this._html);
    },
    querySelectorAll(sel) {
      const out = [];
      const visit = (list) => {
        for (const el of list) {
          if (matchesMiniSel(el, sel)) out.push(el);
          visit(el.children);
        }
      };
      visit(this.children);
      return out;
    },
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    }
  };
}

suite('Prep Phase Modular 7 Tabs & Partial DOM Updates', () => {
  const expectedTabs = ['batask', 'strategy', 'supply', 'interior', 'hr', 'empire', 'pricing'];
  assert.deepEqual(Object.keys(prep.PREP_TAB_RENDERERS).sort(), expectedTabs.sort());
  for (const t of expectedTabs) {
    assert.equal(typeof prep.PREP_TAB_RENDERERS[t], 'function');
  }

  const s = st.createInitialState('sandbox');
  s.placedFurniture.push({ uid: 'f_t1', itemId: 'meja_marmer', col: 1, row: 0 });
  s.furnitureInventory.meja_marmer = 2;
  s.dailyLedger = st.createDailyLedger(s);
  const container = createMiniNode('div');
  let hudCalls = 0;
  prep.renderPrepScreen(container, s, {
    updateHud: () => {
      hudCalls++;
    },
    toast: () => {},
    onOpenShop: () => {},
    onEndlessRetire: () => {}
  });
  assert.equal(container._innerHTMLWrites, 1, 'Outer prep shell must render only once');

  const mainCol = container.querySelector('#prep-main-col');
  assert.ok(mainCol, '#prep-main-col must exist');
  const supplyWritesBefore = mainCol._innerHTMLWrites;

  // 1) Supply micro-clicks (+5, live input typing, buy) must NOT rebuild DOM or replace <input>
  const kopiInput = mainCol.querySelector('.qty-input');
  const kopiPlus5 = mainCol.querySelectorAll('.q-adj').find((b) => b.dataset.ing === 'kopi' && b.dataset.delta === '5');
  const kopiBuyBtn = mainCol.querySelectorAll('.buy-raw-btn').find((b) => b.dataset.ing === 'kopi');
  assert.ok(kopiInput && kopiPlus5 && kopiBuyBtn);

  kopiPlus5.onclick();
  assert.equal(kopiInput.value, '15');
  assert.equal(mainCol.querySelector('.qty-input'), kopiInput, 'qty-input DOM node identity must be preserved');
  assert.equal(mainCol._innerHTMLWrites, supplyWritesBefore, '+5 click must NOT rewrite mainCol.innerHTML');
  assert.equal(container._innerHTMLWrites, 1, '+5 click must NOT rewrite container.innerHTML');

  kopiInput.value = '22';
  kopiInput.oninput();
  assert.ok(kopiBuyBtn.textContent.includes('Beli 22'), 'Buy button updates live on input');
  assert.equal(mainCol._innerHTMLWrites, supplyWritesBefore);

  const stockBefore = s.stock.kopi;
  const kasBefore = s.kas;
  kopiBuyBtn.onclick();
  assert.equal(s.stock.kopi, stockBefore + 22);
  assert.ok(s.kas < kasBefore);
  assert.equal(mainCol._innerHTMLWrites, supplyWritesBefore, 'Buy raw click must NOT rewrite mainCol.innerHTML');
  assert.equal(hudCalls, 1);

  // 2) Switch to Pricing tab -> +Rp1.000 micro-click must update price & BEP without innerHTML rewrite
  const pricingTabBtn = container.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'pricing');
  pricingTabBtn.onclick();
  const pricingWritesBefore = mainCol._innerHTMLWrites;
  const incBtn = mainCol.querySelector('.price-inc');
  const priceMenuId = incBtn.dataset.menu;
  const oldPrice = s.menuPrices[priceMenuId];
  incBtn.onclick();
  assert.equal(s.menuPrices[priceMenuId], oldPrice + cfg.PREP_BALANCE.pricing.priceStep);
  assert.equal(mainCol._innerHTMLWrites, pricingWritesBefore, 'Price +Rp1.000 must NOT rewrite mainCol.innerHTML');
  assert.equal(container._innerHTMLWrites, 1);

  // 3) Switch to Interior tab -> clicking inventory pill must NOT recreate #floorplan-canvas
  const interiorTabBtn = container.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'interior');
  interiorTabBtn.onclick();
  const interiorWritesBefore = mainCol._innerHTMLWrites;
  const canvasRef = mainCol.querySelector('#floorplan-canvas');
  const liftPill = mainCol.querySelectorAll('.inv-pill').find((b) => b.dataset.inv === '');
  assert.ok(canvasRef && liftPill);
  liftPill.onclick();
  assert.equal(mainCol.querySelector('#floorplan-canvas'), canvasRef, 'Floorplan canvas must not be recreated on pill click');
  assert.equal(mainCol._innerHTMLWrites, interiorWritesBefore);
  assert.equal(container._innerHTMLWrites, 1);

  // 4) Smoke-mount remaining tabs (strategy, hr, empire) without errors
  for (const tabId of ['strategy', 'hr', 'empire']) {
    const tabBtn = container.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === tabId);
    tabBtn.onclick();
  }
  assert.equal(container._innerHTMLWrites, 1, 'Tab switching must never rewrite outer container.innerHTML');

  // 5) Smoke-mount Story Day 1 (starts on batask tab) & verify policy partial toggle
  const sStory = st.createInitialState('story');
  sStory.dailyLedger = st.createDailyLedger(sStory);
  const storyContainer = createMiniNode('div');
  prep.renderPrepScreen(storyContainer, sStory, {
    updateHud: () => {},
    toast: () => {},
    onOpenShop: () => {}
  });
  const storyMain = storyContainer.querySelector('#prep-main-col');
  assert.ok(storyMain.querySelector('.ba-option-btn'), 'Story Day 1 starts on batask tab');
  const stratBtn = storyContainer.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'strategy');
  stratBtn.onclick();
  const stratWrites = storyMain._innerHTMLWrites;
  const hematBtn = storyMain.querySelectorAll('.policy-card').find((b) => b.dataset.pkey === 'portionSop' && b.dataset.pval === 'hemat');
  assert.ok(hematBtn);
  hematBtn.onclick();
  assert.equal(sStory.policies.portionSop, 'hemat');
  assert.equal(storyMain._innerHTMLWrites, stratWrites, 'Policy click must NOT rewrite mainCol.innerHTML');
});

// ============================================================
// SUITE 9: Operational Barista Boost / Fokus Seduh (No Instant-Serve)
// ============================================================
suite('Operational Barista Boost & Anti-Instant-Serve', () => {
  const simSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/engine/simulation.js'), 'utf8');
  assert.equal(/c\.prepLeft\s*=\s*0/.test(simSrc), false, 'simulation.js must not instant-serve with c.prepLeft = 0');

  const s = st.createInitialState('story');
  s.dailyLedger = st.createDailyLedger(s);
  const sim = new OperationalSimulation(s, {});
  const menu = gd.MENUS[0];
  const cust = {
    id: 99,
    persona: Object.values(gd.PERSONAS)[0],
    menu,
    isTakeOut: true,
    state: 'waiting_takeout',
    x: 200,
    y: 268,
    prepLeft: 4.0,
    maxPrep: 4.0,
    patienceLeft: 10.0,
    maxPatience: 20.0
  };
  sim.customers.push(cust);

  // Ready initially
  assert.equal(sim.getBaristaBoostStatus().state, 'ready');

  // Spam clicking 10 times on waiting customer MUST NOT instant-serve!
  for (let i = 0; i < 10; i++) {
    sim.handleCanvasClick(cust.x, cust.y - 26);
  }
  assert.equal(s.dailyLedger.servedCount, 0, 'Spam clicking customer must NEVER instant-serve');
  assert.equal(sim.getBaristaBoostStatus().state, 'active');
  const expectedTrimmed = 4.0 * (1 - cfg.OPS_BOOST_BALANCE.targetInstantTrimRatio);
  assert.ok(Math.abs(cust.prepLeft - expectedTrimmed) < 1e-6, 'First click trims prepLeft partially, further clicks do not stack');
  assert.ok(cust.prepLeft >= cfg.OPS_BOOST_BALANCE.minPrepLeftAfterTrimSec);

  // Render live canvas while Fokus Seduh & focusedCustomerId are active
  renderKopitiamScene(createCanvasCtxMock(), s, sim, 1.5, null);

  // Active boost accelerates brewing proportionally via prepSpeedMultiplier
  const beforeTick = cust.prepLeft;
  sim.updateCustomers(1.0);
  const expectedAfterTick = beforeTick - 1.0 * cfg.OPS_BOOST_BALANCE.prepSpeedMultiplier;
  assert.ok(Math.abs(cust.prepLeft - expectedAfterTick) < 1e-6);

  // After active duration expires, boost enters cooldown and blocks reactivation
  sim.update(cfg.OPS_BOOST_BALANCE.activeDurationSec + 0.1);
  assert.equal(sim.getBaristaBoostStatus().state, 'cooldown');
  const blocked = sim.activateBaristaBoost();
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'cooldown');

  // After cooldown finishes, boost returns to ready
  sim.update(cfg.OPS_BOOST_BALANCE.cooldownSec + 0.1);
  assert.equal(sim.getBaristaBoostStatus().state, 'ready');
  if (typeof sfx.stopBgm === 'function') sfx.stopBgm();
});

// ============================================================
// SUITE 10: Employee Stamina, Morale & Role Specializations
// ============================================================
suite('Employee Stamina, Morale & Data-Driven Role Specializations', () => {
  const cfgSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/config/balanceConfig.js'), 'utf8');
  const stateSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/engine/state.js'), 'utf8');
  assert.equal(/udin_logistik/.test(cfgSrc), false, 'balanceConfig.js must not hardcode udin_logistik');
  assert.equal(/udin_logistik/.test(stateSrc), false, 'state.js must not hardcode udin_logistik');

  // 1) Stamina & Morale measurably reduce team output when low
  const sFit = st.createInitialState('story');
  sFit.employees[0].currentStamina = 100;
  sFit.employees[0].morale = 95;
  const fitTeam = st.getTeamStats(sFit);

  const sTired = st.createInitialState('story');
  sTired.employees[0].currentStamina = 15;
  sTired.employees[0].morale = 35;
  const tiredTeam = st.getTeamStats(sTired);

  assert.ok(tiredTeam.speedMult < fitTeam.speedMult, 'Low stamina/morale must lower team speedMult');
  assert.ok(tiredTeam.qualityBonus < fitTeam.qualityBonus, 'Low stamina/morale must lower qualityBonus');
  assert.ok(tiredTeam.serviceBonus < fitTeam.serviceBonus, 'Low stamina/morale must lower serviceBonus');
  assert.ok(tiredTeam.avgConditionPct < fitTeam.avgConditionPct);

  // 2) Data-driven Role Specializations (custom ID proves zero hardcoding!)
  const makeSoloRoleState = (roleType, customId = `custom_${roleType}`) => {
    const s = st.createInitialState('sandbox');
    s.employees = [
      st.normalizeEmployeeRecord({
        id: customId,
        name: `Test ${roleType}`,
        role: roleType,
        roleType,
        dailyWage: 80000,
        stats: { speed: 75, quality: 75, service: 75, stamina: 80 },
        currentStamina: 100,
        morale: 85,
        restingToday: false
      })
    ];
    return s;
  };
  assert.ok(st.getTeamStats(makeSoloRoleState('barista')).drinkSpeedBonus > 0);
  assert.ok(st.getTeamStats(makeSoloRoleState('kasir')).patienceBonusPct > 0);
  assert.ok(st.getTeamStats(makeSoloRoleState('roaster')).tipBonusRate > 0);
  assert.ok(st.getTeamStats(makeSoloRoleState('roaster')).qualityBonus > st.getTeamStats(makeSoloRoleState('barista')).qualityBonus);
  assert.ok(st.getTeamStats(makeSoloRoleState('pelayan')).takeOutSpeedBonus > 0);
  assert.ok(st.getTeamStats(makeSoloRoleState('pelayan')).tableTurnoverBonus > 0);
  assert.equal(st.getTeamStats(makeSoloRoleState('logistik', 'non_udin_id')).wasteReduction, 0.15);
  assert.ok(st.getTeamStats(makeSoloRoleState('manajer')).staminaDrainReduction > 0);
  assert.ok(st.getTeamStats(makeSoloRoleState('manajer')).moraleDecayReduction > 0);

  // 3) Daily drain on work vs recovery on rest (+ Manajer reduces drain)
  const sWork = makeSoloRoleState('barista');
  sWork.dailyLedger = st.createDailyLedger(sWork);
  sWork.dailyLedger.servedCount = 40;
  st.applyEndOfDayClosing(sWork);
  const workedStamina = sWork.employees[0].currentStamina;
  assert.ok(workedStamina < 100, 'Working a shift must drain employee stamina');

  const sWithMgr = makeSoloRoleState('barista');
  sWithMgr.employees.push(
    st.normalizeEmployeeRecord({
      id: 'mgr1',
      name: 'Boss',
      role: 'Manajer',
      roleType: 'manajer',
      dailyWage: 150000,
      stats: { speed: 90, quality: 90, service: 90, stamina: 90 },
      currentStamina: 100,
      morale: 85
    })
  );
  sWithMgr.dailyLedger = st.createDailyLedger(sWithMgr);
  sWithMgr.dailyLedger.servedCount = 40;
  st.applyEndOfDayClosing(sWithMgr);
  assert.ok(sWithMgr.employees[0].currentStamina > workedStamina, 'Manajer role must mitigate daily stamina drain');

  // Rest recovery
  sWork.employees[0].currentStamina = 30;
  sWork.employees[0].morale = 60;
  sWork.employees[0].restingToday = true;
  assert.equal(st.getTeamStats(sWork).count, 0, 'Resting staff must not count toward active shift');
  assert.equal(st.getTeamStats(sWork).restingCount, 1);
  sWork.dailyLedger = st.createDailyLedger(sWork);
  st.applyEndOfDayClosing(sWork);
  assert.equal(sWork.employees[0].currentStamina, 30 + cfg.TEAM_STATS_BALANCE.restStaminaRecover);
  assert.equal(sWork.employees[0].morale, 60 + cfg.TEAM_STATS_BALANCE.restMoraleRecover);
  assert.equal(sWork.employees[0].restingToday, false);
});

// ============================================================
// SUITE 11: Day 3 Ormas & Day 7 Duel Anti-Spoiler & Snapshot
// ============================================================
suite('Day 3 Ormas & Day 7 Duel Anti-Spoiler & Financial Snapshot', () => {
  const d3Src = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/minigames/day3_ormas.js'), 'utf8');
  const d7Src = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/minigames/day7_duel.js'), 'utf8');

  assert.equal(/Cocok untuk mematahkan/i.test(d3Src), false, 'day3_ormas.js must not leak matching answer');
  for (const leak of [
    'hintFormula',
    'Klaim Audit Palsu',
    'Data Valid Buku Kas',
    'Manipulasi Bryan',
    'Salah Rumus',
    'Angka Fiktif',
    'Proposal Lelang Bryan',
    'Data Tanpa Nota'
  ]) {
    assert.equal(d7Src.includes(leak), false, `day7_duel.js must not contain answer leak: ${leak}`);
  }

  // Runtime mount Day 3 Ormas & verify rendered cards have zero spoilers
  const origSetInt = globalThis.setInterval;
  const origClrInt = globalThis.clearInterval;
  const activeTimers = [];
  globalThis.setInterval = (fn) => {
    activeTimers.push(fn);
    return activeTimers.length;
  };
  globalThis.clearInterval = () => {};
  try {
    const d3Root = createMiniNode('div');
    const s3 = st.createInitialState('story');
    mg.MINIGAME_REGISTRY.day3_ormas(d3Root, s3, () => {});
    assert.equal(d3Root.querySelectorAll('.arg-card').length, 4);
    assert.equal(/Cocok untuk mematahkan/i.test(d3Root.innerHTML), false);

    // Runtime mount Day 7 Duel with known financial state (Omzet 10jt, HPP 3.2jt => 32% HPP, 68% Margin; Kas 5.5jt => 110% Solvency)
    const d7Root = createMiniNode('div');
    const s7 = st.createInitialState('story');
    s7.kas = 5500000;
    s7.history = [{ day: 1, revenue: 10000000, cogs: 3200000, tips: 0, vipBonus: 0, opex: 100000, payroll: 95000 }];
    mg.MINIGAME_REGISTRY.day7_duel(d7Root, s7, () => {});

    const snap = d7Root.querySelector('#mg7-fin-snapshot');
    assert.ok(snap, 'Day 7 Duel must render read-only financial snapshot #mg7-fin-snapshot');
    assert.ok(d7Root.innerHTML.includes('Rp10.000.000'), 'Snapshot must show raw Total Omzet');
    assert.ok(d7Root.innerHTML.includes('Rp3.200.000'), 'Snapshot must show raw Total HPP');
    assert.ok(d7Root.innerHTML.includes('Rp6.800.000'), 'Snapshot must show raw Laba Kotor');
    assert.ok(d7Root.innerHTML.includes('Rp5.500.000'), 'Snapshot must show raw Saldo Kas');
    assert.ok(d7Root.innerHTML.includes('Rp5.000.000'), 'Snapshot must show Target Cicilan');
    assert.equal(/=\s*32%|=\s*68%|=\s*110%/.test(d7Root.innerHTML), false, 'Snapshot must not precompute final percentage answers');

    const cards = d7Root.querySelectorAll('.duel-card');
    assert.equal(cards.length, 4, 'Day 7 Duel must render 4 neutral option cards');
    const pctMatches = d7Root.innerHTML.match(/Rasio Modal Bahan \d+%/g) || [];
    assert.equal(new Set(pctMatches).size, 4, 'All 4 Day 7 option percentages must be strictly unique');
  } finally {
    globalThis.setInterval = origSetInt;
    globalThis.clearInterval = origClrInt;
  }
});

// ============================================================
// SUITE 12: Dynamic Branch 2-4 Simulation (Prices, Market HPP, Weather & Role Fit)
// ============================================================
suite('Dynamic Branch 2-4 Simulation (Prices, Market HPP, Weather & Role Fit)', () => {
  const cfgSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/config/balanceConfig.js'), 'utf8');
  const empSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/prep/empireTab.js'), 'utf8');
  assert.equal(/cogsRatio:\s*0\.32/.test(cfgSrc), false, 'Fixed branch cogsRatio 0.32 must be removed');
  assert.equal(/baseDailyRev\s*\*\s*0\.68/.test(empSrc), false, 'Hardcoded 0.68 branch preview must be removed');

  // 1) Menu price hike shifts Campus vs CBD differently based on PERSONAS elasticity
  const sBase = st.createInitialState('sandbox');
  sBase.sandboxWeather = 'normal';
  const kampusBase = st.getBranchDailyProjection(sBase, { id: 'cabang_kampus' });
  const cbdBase = st.getBranchDailyProjection(sBase, { id: 'cabang_cbd' });

  const sHighPrice = st.createInitialState('sandbox');
  sHighPrice.sandboxWeather = 'normal';
  for (const m of gd.MENUS) {
    sHighPrice.menuPrices[m.id] = Math.round(m.basePrice * 1.35);
  }
  const kampusHigh = st.getBranchDailyProjection(sHighPrice, { id: 'cabang_kampus' });
  const cbdHigh = st.getBranchDailyProjection(sHighPrice, { id: 'cabang_cbd' });

  assert.notEqual(kampusHigh.net, kampusBase.net, 'Raising menuPrices must shift branch net profit');
  assert.ok(kampusHigh.demandMult < cbdHigh.demandMult, 'Price-sensitive Campus must lose more volume than CBD on price hike');
  assert.ok(kampusHigh.cogsRatioPct < kampusBase.cogsRatioPct, 'Higher menu price lowers HPP% ratio dynamically');

  // 2) Commodity market spike raises real branch HPP% and reduces net profit
  const sSpike = st.createInitialState('sandbox');
  sSpike.sandboxWeather = 'normal';
  for (const ing of gd.INGREDIENTS) {
    sSpike.marketPrices[ing.id] = Math.round(ing.baseUnitPrice * 1.8);
  }
  const kampusSpike = st.getBranchDailyProjection(sSpike, { id: 'cabang_kampus' });
  assert.ok(kampusSpike.cogsRatioPct > kampusBase.cogsRatioPct, 'Market price spike must increase real branch HPP%');
  assert.ok(kampusSpike.net < kampusBase.net, 'Market price spike must reduce branch net profit');

  // 3) Daily weather affects branches realistically (Rain hurts Campus, boosts Cloud Kitchen Ojol!)
  const sRain = st.createInitialState('sandbox');
  sRain.sandboxWeather = 'rain';
  const sHot = st.createInitialState('sandbox');
  sHot.sandboxWeather = 'hot';
  const kampusRain = st.getBranchDailyProjection(sRain, { id: 'cabang_kampus' });
  const kampusHot = st.getBranchDailyProjection(sHot, { id: 'cabang_kampus' });
  const cloudNormal = st.getBranchDailyProjection(sBase, { id: 'cabang_cloud' });
  const cloudRain = st.getBranchDailyProjection(sRain, { id: 'cabang_cloud' });
  assert.ok(kampusHot.net > kampusRain.net, 'Hot weather should outperform rain at Campus');
  assert.ok(cloudRain.net > cloudNormal.net, 'Rainy weather should boost Cloud Kitchen Ojol net profit');

  // 4) Manager role fit: identical-stat preferred role outperforms mismatched role
  const makeMgrState = (roleType) => {
    const s = st.createInitialState('sandbox');
    s.sandboxWeather = 'normal';
    s.employees = [
      st.normalizeEmployeeRecord({
        id: `mgr_${roleType}`,
        name: 'Test Mgr',
        role: roleType,
        roleType,
        dailyWage: 90000,
        stats: { speed: 75, quality: 75, service: 75, stamina: 85 },
        currentStamina: 100,
        morale: 85,
        assignedBranch: 'cabang_cloud'
      })
    ];
    return s;
  };
  const idealMgrProj = st.getBranchDailyProjection(makeMgrState('pelayan'), { id: 'cabang_cloud' });
  const mismatchMgrProj = st.getBranchDailyProjection(makeMgrState('roaster'), { id: 'cabang_cloud' });
  assert.ok(idealMgrProj.net > mismatchMgrProj.net, 'Preferred role manager must earn higher branch profit than mismatched role');
  assert.ok(idealMgrProj.roleFitLabel.includes('Cocok Ideal'));
  assert.ok(mismatchMgrProj.roleFitLabel.includes('Kurang Cocok'));
});

// ============================================================
// SUITE 13: Character Bonds Real Gameplay Effects & Journal UI
// ============================================================
suite('Character Bonds Real Gameplay Effects & Journal UI', () => {
  // Default start: 0 bond perks unlocked (preserves baseline balance)
  const sBase = st.createInitialState('story');
  const fxBase = st.getBondEffects(sBase);
  assert.equal(fxBase.unlockedCount, 0);

  // 1) Pak Hok (>= 4): -6% ingredient purchase cost & HPP
  const baseKopiCost = st.getIngredientUnitCost(sBase, 'kopi');
  const sHok = st.createInitialState('story');
  st.adjustBond(sHok, 'pakhok', 1); // 3 -> 4
  assert.equal(st.getBondEffects(sHok).perks.pakhok.unlocked, true);
  assert.ok(st.getIngredientUnitCost(sHok, 'kopi') < baseKopiCost, 'Pak Hok bond must discount ingredient cost');

  // 2) Kak Siti (>= 4): morale decay protection & team speed bonus (disabled if kaksitiLeft)
  const teamBase = st.getTeamStats(sBase);
  const sSiti = st.createInitialState('story');
  st.adjustBond(sSiti, 'kaksiti', 1); // 3 -> 4
  const teamSiti = st.getTeamStats(sSiti);
  assert.ok(teamSiti.speedMult > teamBase.speedMult, 'Kak Siti bond must boost team speed');
  assert.ok(teamSiti.moraleDecayReduction > teamBase.moraleDecayReduction, 'Kak Siti bond must protect morale');
  sSiti.flags.kaksitiLeft = true;
  assert.equal(st.getBondEffects(sSiti).perks.kaksiti.unlocked, false, 'Kak Siti bond must deactivate if she left');

  // 3) Engkong (>= 4): -25% crisis surcharge (Jukir) + tip bonuses
  const sEngBase = st.createInitialState('story');
  sEngBase.dayModifiers.jukirPenalty = true;
  sEngBase.dailyLedger = st.createDailyLedger(sEngBase);
  st.recordCashTransaction(sEngBase, 'revenue', 1000000, 'Test rev');
  st.applyEndOfDayClosing(sEngBase);
  const jukirBase = sEngBase.dailyLedger.illegalSurcharges;

  const sEngBond = st.createInitialState('story');
  st.adjustBond(sEngBond, 'engkong', 1); // 3 -> 4
  sEngBond.dayModifiers.jukirPenalty = true;
  sEngBond.dailyLedger = st.createDailyLedger(sEngBond);
  st.recordCashTransaction(sEngBond, 'revenue', 1000000, 'Test rev');
  st.applyEndOfDayClosing(sEngBond);
  const jukirDiscounted = sEngBond.dailyLedger.illegalSurcharges;
  assert.ok(jukirDiscounted < jukirBase, 'Engkong bond must reduce crisis surcharge');
  assert.ok(st.getBondEffects(sEngBond).engkongTipBonus > 0);

  // 4) Bu Ratna (>= 3): +Rp1jt credit limit & -20% loan daily interest rate
  const baseLimit = st.getLoanCreditLimit(sBase);
  const sRatna = st.createInitialState('story');
  st.adjustBond(sRatna, 'ratna', 1); // 2 -> 3
  assert.equal(st.getLoanCreditLimit(sRatna), baseLimit + cfg.BOND_PERKS_BALANCE.ratna.loanCreditLimitBonus);
  const loanRes = st.takeBankLoan(sRatna, gd.LOAN_PRODUCTS[0]); // 2.5% base -> 2.0%
  assert.equal(loanRes.ok, true);
  assert.ok(loanRes.contract.dailyInterestRate < gd.LOAN_PRODUCTS[0].dailyInterestRate, 'Ratna bond must discount loan interest');

  // 5) Bryan (>= 2): market intel unlocked & rival cross-traffic bonus
  const sBryan = st.createInitialState('story');
  st.adjustBond(sBryan, 'bryan', 1); // 1 -> 2
  const fxBryan = st.getBondEffects(sBryan);
  assert.equal(fxBryan.hasMarketIntel, true);
  assert.ok(fxBryan.rivalCrossTrafficBonus > 0);

  // 6) journalModal.js renders all 5 bond cards with active/locked perk boxes & bonus dialog
  const sAll = st.createInitialState('story');
  sAll.bonds = { pakhok: 4, kaksiti: 4, engkong: 4, ratna: 3, bryan: 2 };
  const jRoot = createMiniNode('div');
  jm.renderJournalModal(jRoot, sAll);
  const bondsTabBtn = jRoot.querySelectorAll('.ba-tab-btn').find((b) => b.dataset.jtab === 'bonds');
  assert.ok(bondsTabBtn);
  bondsTabBtn.onclick();
  assert.equal(jRoot.querySelectorAll('[data-bond-card]').length, 5, 'Journal must render all 5 bond cards');
  assert.ok(jRoot.innerHTML.includes('5 / 5 AKTIF'));
  assert.ok(jRoot.innerHTML.includes('EFEK AKTIF'));
  assert.ok(jRoot.innerHTML.includes(cfg.BOND_PERKS_BALANCE.pakhok.bonusDialog));
});

// ============================================================
// SUITE 14: Unified Layout Geometry & 7+ Staff Visibility
// ============================================================
suite('Unified Layout Geometry (layoutConfig.js) & 7+ Staff Visibility', () => {
  const layoutSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/config/layoutConfig.js'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/render/kopitiamCanvas.js'), 'utf8');
  const simSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/engine/simulation.js'), 'utf8');

  assert.equal(/^\s*import\s+/m.test(layoutSrc), false, 'layoutConfig.js must be a pure leaf module with 0 imports');
  assert.equal(/const\s+NAV_ORIGIN_X\s*=/.test(simSrc), false, 'simulation.js must not duplicate NAV_ORIGIN_X');
  assert.equal(/const\s+QUEUE_SLOTS_X\s*=/.test(simSrc), false, 'simulation.js must not duplicate QUEUE_SLOTS_X');
  assert.equal(/const\s+staffSpots\s*=/.test(canvasSrc), false, 'kopitiamCanvas.js must not define local 5-slot staffSpots');
  assert.equal(/export\s+const\s+GRID_ORIGIN_X\s*=/.test(canvasSrc), false, 'kopitiamCanvas.js must not duplicate GRID_ORIGIN_X');

  // Grid round-trip across all 7x3 = 21 cells
  assert.equal(layout.FLOOR_GRID_COLS, 7);
  assert.equal(layout.FLOOR_GRID_ROWS, 3);
  for (let r = 0; r < layout.FLOOR_GRID_ROWS; r++) {
    for (let c = 0; c < layout.FLOOR_GRID_COLS; c++) {
      const pt = layout.gridToCanvasCenter(c, r);
      const back = layout.canvasToGrid(pt.x, pt.y);
      assert.deepEqual(back, { col: c, row: r });
    }
  }

  // All 7+ staff spots exist, stay inside interior bounds, and floor slots do not overlap
  assert.ok(layout.STAFF_SPOTS.length >= 7, 'STAFF_SPOTS must support at least 7 staff');
  const floorSpots = [];
  for (let i = 0; i < 9; i++) {
    const sp = layout.getStaffSpot(i);
    assert.ok(sp.x >= 60 && sp.x <= 900, `Staff spot ${i} x out of bounds: ${sp.x}`);
    assert.ok(sp.y >= 150 && sp.y <= 410, `Staff spot ${i} y out of bounds: ${sp.y}`);
    if (i < layout.STAFF_SPOTS.length && sp.zone === 'floor') floorSpots.push(sp);
  }
  for (let i = 0; i < floorSpots.length; i++) {
    for (let j = i + 1; j < floorSpots.length; j++) {
      assert.ok(Math.abs(floorSpots[i].x - floorSpots[j].x) >= 56, 'Floor staff spots must have >= 56px spacing');
    }
  }

  // Render kopitiam canvas with ALL 7 employees active and confirm 6th & 7th staff tags are actually drawn!
  const s7Staff = st.createInitialState('sandbox');
  s7Staff.employees = gd.EMPLOYEE_ROSTER_POOL.map((e) => st.normalizeEmployeeRecord({ ...JSON.parse(JSON.stringify(e)) }));
  assert.equal(s7Staff.employees.length, 7);
  const drawnTexts = [];
  const noop = () => {};
  const spyCtx = new Proxy(
    {
      canvas: { width: 960, height: 580 },
      fillText: (txt) => drawnTexts.push(String(txt)),
      measureText: (txt) => ({ width: String(txt).length * 7 }),
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop })
    },
    { get: (t, p) => (p in t ? t[p] : noop) }
  );
  renderKopitiamScene(spyCtx, s7Staff, null, 0, null);
  assert.ok(drawnTexts.some((t) => /UDIN/i.test(t)), '6th staff (Bang Udin) must be rendered on canvas');
  assert.ok(drawnTexts.some((t) => /MEI|CICI/i.test(t)), '7th staff (Cici Mei) must be rendered on canvas');
});

// ============================================================
// SUITE 15: Staff Animation & Floor Movement State Machine
// ============================================================
suite('Staff Animation & Floor Movement State Machine', () => {
  const s = st.createInitialState('sandbox');
  s.placedFurniture = [{ uid: 'f_t1', itemId: 'meja_marmer', col: 3, row: 1 }];
  s.employees = gd.EMPLOYEE_ROSTER_POOL.slice(0, 4).map((e) =>
    st.normalizeEmployeeRecord({ ...JSON.parse(JSON.stringify(e)) })
  );
  s.dailyLedger = st.createDailyLedger(s);

  const sim = new OperationalSimulation(s, {});
  assert.equal(sim.staffActors.length, 4);
  assert.equal(sim.awenState, 'idle');
  assert.ok(sim.staffActors.every((a) => a.state === 'idle' && a.x === a.homeX && a.y === a.homeY));

  const floorActor = sim.staffActors.find((a) => a.zone === 'floor');
  assert.ok(floorActor, 'Must have floor staff actor at slot >= 2');

  // Add a waiting dine-in customer -> Awen, counter staff & floor staff shift to 'brewing' & move
  const cust = {
    id: 501,
    persona: Object.values(gd.PERSONAS)[0],
    menu: gd.MENUS[0],
    isTakeOut: false,
    state: 'queue',
    queueSlot: 0,
    tableIdx: -1,
    x: layout.QUEUE_SLOTS_X[0],
    y: layout.CORRIDOR_Y,
    prepLeft: 3.0,
    maxPatience: 20,
    patienceLeft: 18
  };
  sim.customers.push(cust);
  for (let i = 0; i < 6; i++) sim.updateStaffActors(0.2);

  assert.equal(sim.awenState, 'brewing');
  assert.equal(sim.staffActors[0].state, 'brewing');
  assert.equal(floorActor.state, 'brewing');
  assert.ok(Math.hypot(floorActor.x - floorActor.homeX, floorActor.y - floorActor.homeY) > 15, 'Floor staff must actually walk toward counter when order is brewing');

  // Serve customer -> floor staff switches to 'delivering' with cup & walks toward table
  sim.serveCustomer(cust, 1);
  assert.equal(sim.awenState, 'serving');
  assert.equal(floorActor.state, 'delivering');
  assert.equal(floorActor.carryingCup, true);
  assert.equal(floorActor.orderIcon, cust.menu.icon);

  // Render live canvas during active delivery
  renderKopitiamScene(createCanvasCtxMock(), s, sim, 1.5, null);

  // Advance until delivery completes -> serving -> returning -> idle back at home station
  sim.customers = [];
  let sawServing = false;
  let sawReturning = false;
  for (let i = 0; i < 120; i++) {
    sim.updateStaffActors(0.1);
    if (floorActor.state === 'serving') sawServing = true;
    if (floorActor.state === 'returning') sawReturning = true;
    if (sawReturning && floorActor.state === 'idle') break;
  }
  assert.equal(sawServing, true, 'Floor staff must enter serving state upon arriving at table');
  assert.equal(sawReturning, true, 'Floor staff must enter returning state after handoff');
  assert.equal(floorActor.state, 'idle', 'Floor staff must return cleanly to idle at home station');
  assert.equal(floorActor.x, floorActor.homeX);
  assert.equal(floorActor.y, floorActor.homeY);
  assert.equal(floorActor.carryingCup, false);
});

// ============================================================
// SUITE 16: Unified Visual Assets Pipeline, Bank Backdrop & Dynamic Portraits/Sprites
// ============================================================
suite('Unified Visual Assets Pipeline, Bank Backdrop & Dynamic Portraits/Sprites', () => {
  // 1) ASSETS.md, bg_cutscene_bank.webp & manifest.json integrity on disk
  const assetsDocPath = path.join(ROOT_DIR, 'ASSETS.md');
  const bankBgPath = path.join(ROOT_DIR, 'assets/art/bg_cutscene_bank.webp');
  const manifestPath = path.join(ROOT_DIR, 'assets/sprites/manifest.json');
  assert.ok(fs.existsSync(assetsDocPath), 'ASSETS.md must exist');
  assert.ok(fs.existsSync(bankBgPath) && fs.statSync(bankBgPath).size > 10000, 'bg_cutscene_bank.webp must exist and be non-empty');
  assert.ok(fs.existsSync(manifestPath), 'assets/sprites/manifest.json must exist');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.schemaVersion, 2, 'manifest.json must be schemaVersion 2');
  assert.equal(manifest.art?.backgrounds?.bg_bank, './assets/art/bg_cutscene_bank.webp');
  for (const rel of [
    ...Object.values(manifest.art?.backgrounds || {}),
    ...Object.values(manifest.art?.portraits || {}),
    ...Object.values(manifest.art?.cutouts || {})
  ]) {
    const abs = path.join(ROOT_DIR, rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Manifest asset must exist on disk: ${rel}`);
  }

  // 2) Cutscene Engine wires bank_office -> bg_bank & Kopitiam Canvas hooks all staff zones into spriteSheetEngine
  const csSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/cutsceneEngine.js'), 'utf8');
  const kcSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/render/kopitiamCanvas.js'), 'utf8');
  assert.ok(/currentScene === 'bank_office'\s*\?\s*'bg_bank'/.test(csSrc), 'cutsceneEngine.js must map bank_office to bg_bank');
  const empSpriteCalls = kcSrc.match(/drawCustomFullBodySprite\(ctx,\s*emp\.id/g) || [];
  assert.ok(empSpriteCalls.length >= 3, 'kopitiamCanvas.js must support custom full-body sprites for left, right, and floor staff');
  cinema.drawCinemaBackdrop(createCanvasCtxMock(), 960, 540, 'bg_bank', { mood: 'court', t: 1.2 });

  // 3) Unique HR portrait IDs (zero forced recycling) + legacy save migration
  const hrPortraits = gd.EMPLOYEE_ROSTER_POOL.map((e) => e.portrait);
  assert.equal(new Set(hrPortraits).size, gd.EMPLOYEE_ROSTER_POOL.length, 'Every HR employee must have a unique canonical portrait ID');
  const legacyBudi = st.normalizeEmployeeRecord({ id: 'budi_magang', portrait: 'awen', role: 'Barista Junior', stats: { speed: 60, quality: 60, service: 60, stamina: 70 } });
  assert.equal(legacyBudi.portrait, 'budi_magang', 'Legacy saved HR portrait must auto-upgrade to canonical ID');

  // 4) Zero-404 graceful fallback BEFORE custom portraits are dropped in
  assert.equal(atlas.LOADED_ART.portrait_budi_magang, undefined, 'Missing optional HR portrait must not be blindly preloaded (zero 404)');
  assert.equal(atlas.getPortraitUrl('budi_magang'), './assets/art/portrait_awen.webp');
  assert.equal(atlas.getPortraitUrl('rina_kasir'), './assets/art/portrait_ratna.webp');
  const procVip = atlas.getArtImage('portrait_vip_windah');
  assert.ok(procVip, 'VIP portrait without custom image must fall back to procedural canvas');

  // 5) Automatic activation when manifest.json registers new HR portrait, VIP portrait, cutout & full-body sprite
  const applyStats = sprites.applySpriteManifest({
    schemaVersion: 2,
    art: {
      portraits: {
        budi_magang: './assets/art/portrait_budi_magang.webp',
        vip_windah: './assets/art/portrait_vip_windah.webp'
      },
      cutouts: {
        budi_magang: './assets/art/cutout_budi_magang.png'
      }
    },
    characters: {
      dinda_pelayan: {
        walk: { src: './assets/sprites/dinda_pelayan_walk.png', frames: 4, frameW: 96, frameH: 128 }
      }
    }
  });
  assert.equal(applyStats.portraits, 2);
  assert.equal(applyStats.cutouts, 1);
  assert.equal(applyStats.sprites, 1);
  assert.equal(atlas.getPortraitUrl('budi_magang'), './assets/art/portrait_budi_magang.webp');

  // Simulate images loaded -> real studio portraits override fallback & procedural VIP portrait!
  atlas.LOADED_ART.portrait_budi_magang.complete = true;
  atlas.LOADED_ART.portrait_budi_magang.naturalWidth = 256;
  atlas.LOADED_ART.portrait_vip_windah.complete = true;
  atlas.LOADED_ART.portrait_vip_windah.naturalWidth = 256;
  assert.equal(atlas.getArtImage('portrait_budi_magang'), atlas.LOADED_ART.portrait_budi_magang);
  assert.equal(atlas.getArtImage('portrait_vip_windah'), atlas.LOADED_ART.portrait_vip_windah);
  assert.notEqual(atlas.getArtImage('portrait_vip_windah'), procVip);

  sprites.LOADED_SPRITES.dinda_pelayan.walk.img.complete = true;
  sprites.LOADED_SPRITES.dinda_pelayan.walk.img.naturalWidth = 384;
  sprites.LOADED_SPRITES.dinda_pelayan.walk.img.naturalHeight = 128;
  assert.ok(sprites.getCustomSpriteEntry('dinda_pelayan', 'walk'));
  const drewSprite = sprites.drawCustomFullBodySprite(createCanvasCtxMock(), 'dinda_pelayan', 400, 300, { walkPhase: 2, targetHeight: 64 });
  assert.equal(drewSprite, true, 'Loaded floor staff sprite sheet must render cleanly via drawCustomFullBodySprite');
});

// ============================================================
// SUITE 17: Enhanced Visuals & Feedback for 6 HTML Minigames (Task 3.4)
// ============================================================
suite('Enhanced Visuals & Feedback for 6 HTML Minigames', () => {
  const origSetInt = globalThis.setInterval;
  const origClrInt = globalThis.clearInterval;
  const origSetTo = globalThis.setTimeout;
  const origClrTo = globalThis.clearTimeout;
  const origCreateEl = globalThis.document.createElement;
  const origRaf = globalThis.requestAnimationFrame;

  const pendingTimeouts = [];
  const pendingRafs = [];
  let nextId = 1;
  globalThis.setInterval = () => nextId++;
  globalThis.clearInterval = () => {};
  globalThis.setTimeout = (fn) => {
    const id = nextId++;
    pendingTimeouts.push({ id, fn, cancelled: false });
    return id;
  };
  globalThis.clearTimeout = (id) => {
    const entry = pendingTimeouts.find((t) => t.id === id);
    if (entry) entry.cancelled = true;
  };
  globalThis.requestAnimationFrame = (fn) => {
    const id = nextId++;
    pendingRafs.push({ id, fn, cancelled: false });
    return id;
  };
  const origCancelRaf = globalThis.cancelAnimationFrame;
  globalThis.cancelAnimationFrame = (id) => {
    const entry = pendingRafs.find((r) => r.id === id);
    if (entry) entry.cancelled = true;
  };
  globalThis.document.createElement = (tag) => createMiniNode(tag);

  const flushOneRaf = () => {
    const batch = pendingRafs.splice(0, pendingRafs.length);
    for (const item of batch) {
      if (!item.cancelled) item.fn(1000);
    }
  };

  const flushTimeouts = () => {
    while (pendingTimeouts.length) {
      const item = pendingTimeouts.shift();
      if (!item.cancelled) item.fn();
    }
  };

  try {
    const s = st.createInitialState('sandbox');
    s.day = 7;

    // 1) Day 4 Traffic: 3-Layer Pixel-Art Canvas (zero HTML grid & zero OS emoji), timer/combo HUD & hint-to-win flow
    let d4Won = null;
    const d4Root = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day4_traffic(d4Root, s, (won) => {
      d4Won = won;
    });
    assert.ok(d4Root.querySelector('#mg4-tbar'), 'Day 4 must render diegetic timer progress bar');
    const d4Canvas = d4Root.querySelector('#mg4-canvas');
    assert.ok(d4Canvas, 'Day 4 must render full 820x430 pixel-art stage canvas');
    assert.equal(d4Root.querySelectorAll('.road-tile').length, 0, 'Day 4 must eliminate plain HTML road-tile button grid');
    assert.equal(/[🏬🚧🚙🚚☕📍]/.test(d4Root.innerHTML), false, 'Day 4 stage must not use raw OS emojis');
    // Test clicking fixed block (buzz) and hint-to-win flow
    d4Canvas._day4ActOnTile(0, 3);
    flushOneRaf();
    const hint4 = d4Root.querySelector('#mg4-hint');
    for (let i = 0; i < 12 && d4Won === null; i++) {
      hint4.onclick();
      if (d4Root.querySelector('.mg-outcome-overlay')) break;
    }
    assert.ok(d4Root.querySelector('.mg-outcome-overlay'), 'Day 4 must show outcome animation banner on win');
    flushOneRaf();
    flushTimeouts();
    assert.equal(d4Won, true, 'Day 4 must finish(true) after solving route');

    // 2) Day 6 Audit: 3-Layer Wooden Ledger Desk Pixel-Art Canvas (zero plain HTML cards), decoy buzz, 5 physical stamps & win
    let d6Won = null;
    const d6Root = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day6_audit(d6Root, s, (won) => {
      d6Won = won;
    });
    assert.ok(d6Root.querySelector('#mg6-tbar'), 'Day 6 must render diegetic timer progress bar');
    const d6Canvas = d6Root.querySelector('#mg6-canvas');
    assert.ok(d6Canvas, 'Day 6 must render full 820x430 pixel-art ledger desk canvas');
    assert.equal(d6Root.querySelectorAll('.doc-paper').length, 0, 'Day 6 must eliminate plain HTML doc-paper cards');
    assert.equal(/[🔍📜⚖️❌✅]/.test(d6Root.innerHTML), false, 'Day 6 stage must not use raw OS emojis');
    d6Canvas._day6InspectZoneById('decoy_claim');
    assert.ok(d6Root.querySelector('#mg6-stage').classList.contains('mg-shake-soft'), 'Decoy inspection must trigger stage shake');
    for (const spotId of ['stempel', 'reg', 'tgl', 'meterai', 'ttd']) {
      d6Canvas._day6InspectZoneById(spotId);
    }
    flushOneRaf();
    assert.ok(d6Root.querySelector('.mg-outcome-overlay'), 'Day 6 must show outcome banner when all 5 spots stamped');
    flushTimeouts();
    assert.equal(d6Won, true, 'Day 6 must finish(true) after stamping all 5 frauds');

    // 3) Endless BPOM: 3-Layer Kitchen Inspection Rack Canvas (zero HTML card grid & zero OS emojis), -3s wrong penalty & A+ win
    let bpomWon = null;
    const bpomRoot = createMiniNode('div');
    mg.MINIGAME_REGISTRY.endless_bpom_inspect(bpomRoot, s, (won) => {
      bpomWon = won;
    });
    assert.ok(bpomRoot.querySelector('#mge2-tbar'), 'BPOM must render diegetic timer bar');
    assert.ok(bpomRoot.querySelector('#mge2-grade'), 'BPOM must render hygiene grade badge');
    const bpomCanvas = bpomRoot.querySelector('#mge2-canvas');
    assert.ok(bpomCanvas, 'BPOM must render full 820x430 kitchen inspection canvas');
    assert.equal(bpomRoot.querySelectorAll('.mge2-card').length, 0, 'BPOM must eliminate plain HTML card button grid');
    assert.equal(/[🪳🥛🧽🍞🧪🗑️🍳☕🧊🥚🧴🍽️]/.test(bpomRoot.innerHTML), false, 'BPOM stage must not use raw OS emojis');
    const bpomItems = bpomCanvas._bpomItems;
    assert.equal(bpomItems.length, 12, 'BPOM must stage all 12 kitchen items');
    const goodIdx = bpomItems.findIndex((it) => !it.bad);
    assert.ok(goodIdx >= 0, 'BPOM must include clean items');
    const tBeforeWrong = parseInt(bpomRoot.querySelector('#mge2-timer').textContent, 10);
    bpomCanvas._bpomInspectSlot(goodIdx);
    assert.ok(bpomRoot.querySelector('#mge2-stage').classList.contains('mg-shake-hard'), 'Wrong BPOM click must trigger hard shake');
    assert.equal(parseInt(bpomRoot.querySelector('#mge2-timer').textContent, 10), tBeforeWrong - cfg.MINIGAME_BALANCE.endless_bpom_inspect.wrongClickTimePenaltySec, 'Wrong BPOM click must deduct exact config penalty (-3s)');
    const badIndices = bpomItems.map((it, i) => (it.bad ? i : -1)).filter((i) => i >= 0);
    assert.equal(badIndices.length, 7, 'BPOM must have exactly 7 bad items');
    for (const bi of badIndices) bpomCanvas._bpomInspectSlot(bi);
    flushOneRaf();
    assert.equal(bpomRoot.querySelector('#mge2-grade').textContent, 'NILAI: A+');
    flushTimeouts();
    assert.equal(bpomWon, true, 'BPOM must finish(true) after cleaning all 7 bad items');

    // 4) Endless Fake QRIS: 3-Layer Cashier Corner Canvas (Acrylic Stand + POS + Cash Drawer + UV Scanner), no outer DOM wipe
    let qrisWon = null;
    const qrisRoot = createMiniNode('div');
    mg.MINIGAME_REGISTRY.endless_fake_qris(qrisRoot, s, (won) => {
      qrisWon = won;
    });
    assert.equal(qrisRoot._innerHTMLWrites, 1, 'QRIS shell should mount once');
    assert.ok(qrisRoot.querySelector('#mge3-tbar'), 'QRIS must render diegetic timer bar');
    const qrisCanvas = qrisRoot.querySelector('#mge3-canvas');
    assert.ok(qrisCanvas, 'QRIS must render full 820x430 cashier corner canvas');
    assert.equal(qrisRoot.querySelectorAll('.qris-phone-frame').length, 0, 'QRIS must eliminate plain HTML phone card');
    assert.equal(/[📱✅❌💰]/.test(qrisRoot.innerHTML), false, 'QRIS stage must not use raw OS emojis');
    const qrisCases = qrisCanvas._qrisGetCases();
    assert.equal(qrisCases.length, cfg.MINIGAME_BALANCE.endless_fake_qris.totalCases);
    // Judge all 5 cases accurately -> verify verdict stamps & win
    for (let i = 0; i < qrisCases.length; i++) {
      qrisCanvas._qrisJudge(qrisCases[i].valid);
      assert.ok(qrisCanvas._qrisGetVerdict(), 'QRIS judgment must stamp verdict on canvas smartphone');
      flushOneRaf();
      flushTimeouts();
    }
    assert.equal(qrisRoot._innerHTMLWrites, 1, 'QRIS judgment must not wipe outer root.innerHTML');
    assert.equal(qrisWon, true, 'QRIS must finish(true) when all 5 audits are accurate');

    // 5) Endless Blackout: 3-Layer Dark Kitchen & Metal MCB Canvas (zero HTML switches), blocked crank feedback & 100% win
    let blkWon = null;
    const blkRoot = createMiniNode('div');
    mg.MINIGAME_REGISTRY.endless_blackout(blkRoot, s, (won) => {
      blkWon = won;
    });
    assert.ok(blkRoot.querySelector('#mge4-tbar'), 'Blackout must render diegetic timer bar');
    const blkCanvas = blkRoot.querySelector('#mge4-canvas');
    assert.ok(blkCanvas, 'Blackout must render full 820x430 dark kitchen & MCB canvas');
    assert.equal(blkRoot.querySelectorAll('.mcb-switch-btn').length, 0, 'Blackout must eliminate plain HTML MCB switch buttons');
    assert.equal(/[⚡🔌💡🔥]/.test(blkRoot.innerHTML), false, 'Blackout stage must not use raw OS emojis');
    // Cranking while MCBs are tripped must shake & NOT raise power
    const pwrBefore = blkRoot.querySelector('#mge4-pwr').textContent;
    blkCanvas._blackoutCrank();
    assert.equal(blkRoot.querySelector('#mge4-pwr').textContent, pwrBefore, 'Cranking with tripped MCB must not raise power');
    assert.ok(blkRoot.querySelector('#mge4-stage').classList.contains('mg-shake-hard'));
    // Flip all tripped MCBs ON, then crank to 100%
    for (let i = 0; i < 6; i++) blkCanvas._blackoutFlip(i);
    assert.equal(blkCanvas._blackoutBreakers.every(Boolean), true, 'All 6 tripped MCBs must flip ON');
    for (let c = 0; c < 15 && blkWon === null; c++) {
      blkCanvas._blackoutCrank();
      if (blkRoot.querySelector('.mg-outcome-overlay')) break;
    }
    assert.ok(blkRoot.querySelector('.mg-outcome-overlay'), 'Blackout must show outcome overlay on 100% power');
    flushOneRaf();
    flushTimeouts();
    assert.equal(blkWon, true, 'Blackout must finish(true) at 100% power');

    // 6) Endless Flash Viral: 3-Layer Packed Kopitiam & Camera Flashes Canvas (zero HTML buttons/cards), wrong-step -2s & 5-order win
    let viralWon = null;
    const viralRoot = createMiniNode('div');
    mg.MINIGAME_REGISTRY.endless_flash_viral(viralRoot, s, (won) => {
      viralWon = won;
    });
    assert.equal(viralRoot._innerHTMLWrites, 1, 'Flash Viral outer shell must mount once');
    assert.ok(viralRoot.querySelector('#mge5-tbar'), 'Flash Viral must render diegetic timer bar');
    const viralCanvas = viralRoot.querySelector('#mge5-canvas');
    assert.ok(viralCanvas, 'Flash Viral must render full 820x430 bustling kopitiam canvas');
    assert.equal(viralRoot.querySelectorAll('.mge5-ing').length, 0, 'Flash Viral must eliminate plain HTML ingredient buttons');
    assert.equal(/[☕🥛🧊🍞🥚✅📸🔥]/.test(viralRoot.innerHTML), false, 'Flash Viral stage must not use raw OS emojis');
    // Test wrong ingredient deducts exact penalty (-2s)
    const curOrder0 = viralCanvas._viralGetOrder();
    const wrongKey = ['kopi', 'susu', 'es', 'roti', 'telur'].find((k) => k !== curOrder0.seq[0]);
    const tViralBefore = parseInt(viralRoot.querySelector('#mge5-timer').textContent, 10);
    viralCanvas._viralPick(wrongKey);
    assert.equal(parseInt(viralRoot.querySelector('#mge5-timer').textContent, 10), tViralBefore - cfg.MINIGAME_BALANCE.endless_flash_viral.wrongStepTimePenaltySec, 'Wrong Flash Viral step must deduct exact config penalty (-2s)');
    // Complete all 5 viral orders cleanly -> win!
    for (let ord = 0; ord < cfg.MINIGAME_BALANCE.endless_flash_viral.targetOrders; ord++) {
      const recipe = viralCanvas._viralGetOrder();
      for (const ingKey of recipe.seq) viralCanvas._viralPick(ingKey);
    }
    flushOneRaf();
    assert.equal(viralRoot._innerHTMLWrites, 1, 'Flash Viral actions must never wipe outer root.innerHTML');
    flushTimeouts();
    assert.equal(viralWon, true, 'Flash Viral must finish(true) after serving all 5 viral orders');
  } finally {
    globalThis.setInterval = origSetInt;
    globalThis.clearInterval = origClrInt;
    globalThis.setTimeout = origSetTo;
    globalThis.clearTimeout = origClrTo;
    globalThis.document.createElement = origCreateEl;
    globalThis.requestAnimationFrame = origRaf;
    globalThis.cancelAnimationFrame = origCancelRaf;
  }
});

// ============================================================
// SUITE 18: Web Audio Master Pipeline, Dual-Deck Crossfade & Dynamic SFX Pitch
// ============================================================
suite('Web Audio Master Pipeline, Dual-Deck Crossfade & Dynamic SFX Pitch', () => {
  const origSetInt = globalThis.setInterval;
  const origClrInt = globalThis.clearInterval;
  const origSetTo = globalThis.setTimeout;
  const origClrTo = globalThis.clearTimeout;

  const intervals = new Map();
  const timeouts = new Map();
  let timerSeq = 1;

  globalThis.setInterval = (fn) => {
    const id = timerSeq++;
    intervals.set(id, fn);
    return id;
  };
  globalThis.clearInterval = (id) => intervals.delete(id);
  globalThis.setTimeout = (fn) => {
    const id = timerSeq++;
    timeouts.set(id, fn);
    return id;
  };
  globalThis.clearTimeout = (id) => timeouts.delete(id);

  function createMockAudioContext({ withExtras = true } = {}) {
    const created = { gains: [], filters: [], compressors: [], delays: [], oscs: [] };
    const makeParam = (init = 0) => {
      const p = {
        value: init,
        ramps: [],
        setValueAtTime(v) {
          this.value = v;
        },
        linearRampToValueAtTime(v, t) {
          this.ramps.push({ kind: 'linear', value: v, time: t });
          this.value = v;
        },
        exponentialRampToValueAtTime(v, t) {
          this.ramps.push({ kind: 'exp', value: v, time: t });
          this.value = v;
        },
        cancelScheduledValues() {}
      };
      return p;
    };
    const makeNode = (kind) => ({
      kind,
      connections: [],
      disconnected: false,
      connect(dest) {
        this.connections.push(dest);
        return dest;
      },
      disconnect() {
        this.disconnected = true;
      }
    });

    const ctx = {
      state: 'running',
      currentTime: 10.0,
      sampleRate: 44100,
      destination: { kind: 'destination' },
      resume: () => Promise.resolve(),
      createGain() {
        const n = { ...makeNode('gain'), gain: makeParam(1) };
        created.gains.push(n);
        return n;
      },
      createOscillator() {
        const n = { ...makeNode('osc'), type: 'sine', frequency: makeParam(440), start() {}, stop() {} };
        created.oscs.push(n);
        return n;
      },
      createBiquadFilter() {
        const n = { ...makeNode('biquad'), type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1), gain: makeParam(0) };
        created.filters.push(n);
        return n;
      },
      createBuffer: (_ch, len) => ({ getChannelData: () => new Float32Array(len) }),
      createBufferSource: () => ({ ...makeNode('buf'), buffer: null, start() {}, stop() {} }),
      _created: created
    };

    if (withExtras) {
      ctx.createDynamicsCompressor = () => {
        const n = {
          ...makeNode('compressor'),
          threshold: makeParam(-24),
          knee: makeParam(30),
          ratio: makeParam(12),
          attack: makeParam(0.003),
          release: makeParam(0.25)
        };
        created.compressors.push(n);
        return n;
      };
      ctx.createDelay = () => {
        const n = { ...makeNode('delay'), delayTime: makeParam(0) };
        created.delays.push(n);
        return n;
      };
    }
    return ctx;
  }

  try {
    // 1) Full master graph: warmth lowshelf + lowpass, dynamics compressor, dual damped delay/reverb send
    const eng = new SoundEngine();
    const mockCtx = createMockAudioContext({ withExtras: true });
    eng.ctx = mockCtx;
    eng.ensureContext();
    const info = eng.getPipelineInfo();
    assert.equal(info.initialized, true);
    assert.equal(info.hasCompressor, true, 'Master pipeline must include DynamicsCompressorNode');
    assert.equal(info.hasWarmthFilter, true, 'Master pipeline must include warmth lowshelf + lowpass filters');
    assert.equal(info.hasDelayReverb, true, 'Master pipeline must include dual-tap delay/reverb send');
    assert.equal(mockCtx._created.compressors.length, 1);
    assert.equal(mockCtx._created.delays.length, 2);
    assert.equal(eng.graph.bgmBus.connections.includes(mockCtx.destination), false, 'BGM bus must route through master warmth/compressor chain, not raw destination');
    assert.equal(eng.graph.sfxBus.connections.includes(mockCtx.destination), false, 'SFX bus must route through master warmth/compressor chain, not raw destination');
    assert.equal(eng.graph.masterGain.connections.includes(mockCtx.destination), true);

    // 2) Dual-deck smooth crossfade on phase & VIP switch (old track ramps down, new track ramps up)
    eng.playTrack('ops');
    const opsDeck = eng.activeDeck;
    assert.equal(opsDeck.id, 'ops');
    assert.equal(eng.fadingDecks.length, 0);

    eng.playTrack('vip_windah');
    const vipDeck = eng.activeDeck;
    assert.equal(vipDeck.id, 'vip_windah');
    assert.equal(eng.fadingDecks.length, 1, 'Previous deck must fade out smoothly instead of cutting abruptly');
    assert.equal(eng.fadingDecks[0], opsDeck);
    assert.ok(opsDeck.dryGain.gain.ramps.some((r) => r.value <= 0.001), 'Retiring deck must ramp gain down smoothly');
    assert.ok(vipDeck.dryGain.gain.ramps.some((r) => r.value === 1.0), 'Incoming deck must ramp gain up smoothly');

    // Run one beat step on active VIP deck -> notes connect through deck gain (not raw destination)
    const oscBeforeBeat = mockCtx._created.oscs.length;
    intervals.get(vipDeck.timer)();
    assert.ok(mockCtx._created.oscs.length > oscBeforeBeat, 'Active deck sequencer must play notes');

    // Completing crossfade timeout cleanly disposes & disconnects old opsDeck
    for (const [, fn] of [...timeouts.entries()]) fn();
    assert.equal(opsDeck.disposed, true);
    assert.equal(opsDeck.dryGain.disconnected, true);
    assert.equal(eng.fadingDecks.length, 0);

    // Rapid track churn (ops -> vip_windah -> ops_rush -> report) caps fading decks & cleans up on stopBgm()
    eng.playTrack('ops_rush');
    eng.playTrack('report');
    eng.playTrack('prep');
    assert.ok(eng.fadingDecks.length <= 2, 'Rapid track switches must cap concurrent fading decks');
    eng.stopBgm();
    assert.equal(eng.activeDeck, null);
    assert.equal(eng.fadingDecks.length, 0);
    assert.equal(intervals.size, 0, 'stopBgm must clear every active and fading deck interval');

    // 3) Dynamic pitch variation on consecutive coin() payments & ascending combo(streak)
    const oscCount0 = mockCtx._created.oscs.length;
    eng.coin();
    const pCoin1 = eng._lastSfxPitch;
    const coin1Oscs = mockCtx._created.oscs.length - oscCount0;
    mockCtx.currentTime += 0.25;
    eng.coin();
    const pCoin2 = eng._lastSfxPitch;
    mockCtx.currentTime += 0.25;
    eng.coin();
    mockCtx.currentTime += 0.25;
    const oscBeforeStreak3 = mockCtx._created.oscs.length;
    eng.coin(); // streak index 3 -> adds sparkle 3rd chime!
    const pCoin4 = eng._lastSfxPitch;
    const coin4Oscs = mockCtx._created.oscs.length - oscBeforeStreak3;
    assert.ok(pCoin2 > pCoin1, 'Rapid consecutive coin() must climb in pitch');
    assert.ok(pCoin4 > pCoin2, 'Continued coin burst must continue climbing pitch');
    assert.equal(coin1Oscs, 2);
    assert.equal(coin4Oscs, 3, 'High coin burst streak (>=3) must add sparkling harmonic chime');

    eng.combo(2);
    const pCombo2 = eng._lastSfxPitch;
    const oscBeforeC5 = mockCtx._created.oscs.length;
    eng.combo(5);
    const pCombo5 = eng._lastSfxPitch;
    const c5Oscs = mockCtx._created.oscs.length - oscBeforeC5;
    eng.combo(8);
    const pCombo8 = eng._lastSfxPitch;
    assert.ok(pCombo5 > pCombo2 && pCombo8 > pCombo5, 'combo(streak) must ascend musically with streak');
    assert.equal(c5Oscs, 3, 'combo(>=5) must layer bright octave shimmer tone');

    // 4) Mute & unmute toggle cleanly silences master & resumes BGM
    eng.playTrack('ops');
    assert.equal(eng.toggleMute(), true);
    assert.equal(eng.activeDeck, null);
    assert.ok(eng.graph.masterGain.gain.value <= 0.001);
    assert.equal(eng.toggleMute(), false);
    assert.equal(eng.activeDeck.id, 'ops');
    eng.stopBgm();

    // 5) Graceful fallback on minimal AudioContext without compressor/delay
    const bareEng = new SoundEngine();
    bareEng.ctx = createMockAudioContext({ withExtras: false });
    bareEng.ensureContext();
    assert.equal(bareEng.getPipelineInfo().hasCompressor, false);
    assert.equal(bareEng.getPipelineInfo().hasDelayReverb, false);
    bareEng.coin();
    bareEng.combo(4);
    bareEng.playTrack('prep');
    bareEng.stopBgm();

    // 6) VIP Streamer custom MP3 audio tracks match assets/audio/*.mp3 on disk & DeanKT keeps procedural BGM
    const expectedVipFiles = {
      vip_windah: './assets/audio/Windah Basudara.mp3',
      vip_miawaug: './assets/audio/Miawaug.mp3',
      vip_luthfi: './assets/audio/Luthfi Halimawan.mp3',
      vip_tara: './assets/audio/Tara Arts.mp3',
      vip_arap: './assets/audio/Reza Arap.mp3'
    };
    for (const [trackId, relSrc] of Object.entries(expectedVipFiles)) {
      assert.equal(TRACK_AUDIO_FILES[trackId], relSrc, `TRACK_AUDIO_FILES must map ${trackId} -> ${relSrc}`);
      const absPath = path.join(ROOT_DIR, relSrc.replace(/^\.\//, ''));
      assert.ok(fs.existsSync(absPath) && fs.statSync(absPath).size > 100000, `VIP MP3 must exist on disk: ${relSrc}`);
      assert.ok(gd.VIP_STREAMERS.some((v) => v.bgmTrack === trackId), `VIP_STREAMERS must reference ${trackId}`);
    }
    assert.equal(TRACK_AUDIO_FILES.vip_deankt, undefined, 'DeanKT must stay on procedural Lo-Fi BGM (no custom MP3)');

    const prevAudio = globalThis.Audio;
    const createdAudioEls = [];
    globalThis.Audio = class MockAudio {
      constructor(src) {
        this.src = src;
        this.loop = false;
        this.preload = '';
        this.volume = 1;
        this.currentTime = 0;
        this.paused = true;
        this.playCount = 0;
        this.pauseCount = 0;
        createdAudioEls.push(this);
      }
      addEventListener() {}
      play() { this.paused = false; this.playCount++; return Promise.resolve(); }
      pause() { this.paused = true; this.pauseCount++; }
    };
    try {
      const vipEng = new SoundEngine();
      vipEng.muted = false;
      vipEng.ctx = createMockAudioContext({ withExtras: true });
      vipEng.playTrack('ops', true, { fadeSec: 0.1 });
      assert.equal(Boolean(vipEng.activeDeck.isFileDeck), false, 'Normal ops track must use synth deck');

      vipEng.playTrack('vip_windah', false, { fadeSec: 0.12 });
      assert.equal(vipEng.activeDeck.isFileDeck, true, 'Windah VIP must launch MP3 file deck');
      assert.equal(vipEng.activeDeck.audioSrc, './assets/audio/Windah%20Basudara.mp3');
      assert.equal(createdAudioEls[0].loop, true, 'VIP MP3 deck must loop');
      assert.equal(createdAudioEls[0].playCount, 1, 'VIP MP3 deck must start playing');

      // DeanKT falls back cleanly to procedural synth deck while fading out previous MP3
      vipEng.playTrack('vip_deankt', false, { fadeSec: 0.12 });
      assert.equal(Boolean(vipEng.activeDeck.isFileDeck), false, 'DeanKT must use procedural synth deck');
      vipEng.stopBgm();
      assert.equal(createdAudioEls[0].paused, true, 'stopBgm must cleanly pause and dispose MP3 deck');
    } finally {
      globalThis.Audio = prevAudio;
    }
  } finally {
    globalThis.setInterval = origSetInt;
    globalThis.clearInterval = origClrInt;
    globalThis.setTimeout = origSetTo;
    globalThis.clearTimeout = origClrTo;
  }
});

// ============================================================
// SUITE 19: Modular CSS Architecture, !important Budget & Consistent Breakpoints
// ============================================================
suite('Modular CSS Architecture, !important Budget & Consistent Breakpoints', () => {
  const orderedCss = ['base.css', 'layout.css', 'prep.css', 'ops.css', 'modals.css', 'minigames.css'];
  assert.equal(fs.existsSync(path.join(ROOT_DIR, 'css/style.css')), false, 'Legacy monolithic css/style.css must be removed');

  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.equal(html.includes('style.css'), false, 'index.html must not reference legacy style.css');

  let prevIdx = -1;
  let totalImportant = 0;
  const distinctMedias = new Set();

  for (const fname of orderedCss) {
    const fpath = path.join(ROOT_DIR, 'css', fname);
    assert.ok(fs.existsSync(fpath), `Modular stylesheet missing: css/${fname}`);

    const linkIdx = html.indexOf(`./css/${fname}`);
    assert.ok(linkIdx > prevIdx, `index.html must load ./css/${fname} in strict cascade order`);
    prevIdx = linkIdx;

    const css = fs.readFileSync(fpath, 'utf8');
    assert.ok(css.length > 500, `css/${fname} must be non-trivial`);

    // Balanced braces & comments
    const openBraces = (css.match(/\{/g) || []).length;
    const closeBraces = (css.match(/\}/g) || []).length;
    assert.equal(openBraces, closeBraces, `Unbalanced braces in css/${fname}`);
    const openComments = (css.match(/\/\*/g) || []).length;
    const closeComments = (css.match(/\*\//g) || []).length;
    assert.equal(openComments, closeComments, `Unbalanced comments in css/${fname}`);

    const imps = (css.match(/!important/g) || []).length;
    totalImportant += imps;
    if (fname !== 'base.css') {
      assert.equal(imps, 0, `css/${fname} must have zero !important declarations (found ${imps})`);
    }

    const medias = css.match(/@media\s*\([^)]+\)/g) || [];
    for (const m of medias) {
      distinctMedias.add(m.replace(/\s+/g, ' ').trim());
    }
  }

  assert.ok(totalImportant <= 1, `Total !important across all modular CSS must be <= 1 (found ${totalImportant})`);
  for (const m of distinctMedias) {
    assert.ok(
      m === '@media (max-width: 1024px)' || m === '@media (max-width: 768px)',
      `Unexpected non-standard breakpoint: ${m}`
    );
  }
  assert.equal(distinctMedias.size, 2, 'Exactly 2 standardized responsive breakpoints (1024px & 768px) must be used');

  // Verify key 1024px anti-overlap rules exist
  const layoutCss = fs.readFileSync(path.join(ROOT_DIR, 'css/layout.css'), 'utf8');
  const opsCss = fs.readFileSync(path.join(ROOT_DIR, 'css/ops.css'), 'utf8');
  const prepCss = fs.readFileSync(path.join(ROOT_DIR, 'css/prep.css'), 'utf8');
  assert.ok(layoutCss.includes('.hud-bar') && layoutCss.includes('flex-wrap: wrap'), 'layout.css must wrap HUD bar cleanly at 1024px');
  assert.ok(opsCss.includes('.ops-boost-btn') && opsCss.includes('.ops-layout'), 'ops.css must keep Fokus Seduh & Ops layout clean at 1024px');
  assert.ok(prepCss.includes('.prep-grid') && prepCss.includes('.city-map-layout'), 'prep.css must collapse Prep & City Map cleanly at 1024px');
});

// ============================================================
// SUITE 20: Prep Cognitive Load Reduction, Day 1 Guide, Causal Highlights & BA Glossary
// ============================================================
suite('Prep Cognitive Load Reduction, Day 1 Guide, Causal Highlights & BA Glossary', () => {
  // 1) All BA glossary terms (including opex & laba_rugi) exist and render accessible tooltips
  for (const key of ['hpp_live', 'margin_kontribusi', 'solvabilitas', 'fifo', 'matriks_bcg', 'bep', 'opex', 'laba_rugi']) {
    const entry = glossary.BA_GLOSSARY[key];
    assert.ok(entry && entry.term && entry.short && entry.formula && entry.plain, `BA_GLOSSARY missing fields for ${key}`);
    const html = glossary.renderBaTerm(key);
    assert.ok(html.includes('ba-term-tip') && html.includes('tabindex="0"') && html.includes('data-tooltip="'), `Tooltip HTML malformed for ${key}`);
    assert.ok(!entry.short.includes('—') && !entry.short.includes(';'), `BA_GLOSSARY ${key} must not contain em-dash or semicolon`);
  }

  // 2) Story Day 1 Prep: 2 tab clusters (Priority vs Expansion), Day 1 guide & causal highlights
  const s1 = st.createInitialState('story');
  s1.dailyLedger = st.createDailyLedger(s1);
  const c1 = createMiniNode('div');
  prep.renderPrepScreen(c1, s1, {
    updateHud: () => {},
    toast: () => {},
    onOpenShop: () => {}
  });
  assert.equal(c1._innerHTMLWrites, 1, 'Prep shell must still render only once');

  const priGroup = c1.querySelector('[data-tab-group="priority"]');
  const expGroup = c1.querySelector('[data-tab-group="expansion"]');
  assert.ok(priGroup && expGroup, 'Prep tabs must be visually grouped into Priority and Expansion clusters');
  const priTabs = priGroup.querySelectorAll('.prep-tab').map((b) => b.dataset.tab);
  const expTabs = expGroup.querySelectorAll('.prep-tab').map((b) => b.dataset.tab);
  assert.deepEqual(priTabs, ['batask', 'supply', 'pricing']);
  assert.deepEqual(expTabs, ['strategy', 'interior', 'hr', 'empire']);

  const guide = c1.querySelector('#prep-day1-guide');
  assert.ok(guide && !guide.classList.contains('hidden'), 'Day 1 guide must appear on Day 1');
  const banner = c1.querySelector('#prep-cause-effect-banner');
  assert.ok(banner && banner.classList.contains('hidden'), 'Cause-and-effect banner starts hidden before player edits');

  // Click Step 3 in Day 1 guide -> jumps to pricing tab & marks Step 3 done + shows BA tooltips
  c1.querySelector('#guide-step-3').onclick();
  assert.ok(c1.querySelector('#guide-step-3').classList.contains('done'), 'Step 3 must mark done after visiting Pricing tab');
  const mainCol = c1.querySelector('#prep-main-col');
  assert.ok(mainCol.querySelector('[data-ba-term="hpp_live"]'), 'Pricing tab must display HPP Live tooltip');
  assert.ok(mainCol.querySelector('[data-ba-term="margin_kontribusi"]'), 'Pricing tab must display Margin Kontribusi tooltip');
  assert.ok(mainCol.querySelector('[data-ba-term="bep"]'), 'Pricing tab must display BEP tooltip');

  // Raising a menu price immediately reveals cause-and-effect banner & pulses Sidebar BEP card (partial DOM!)
  const incBtn = mainCol.querySelector('.price-inc');
  incBtn.onclick();
  assert.equal(banner.classList.contains('hidden'), false, 'Price change must reveal cause-and-effect banner');
  assert.ok(c1.querySelector('#prep-cause-effect-text').innerHTML.includes('Margin Kontribusi'), 'Banner must explain margin/BEP cause-and-effect');
  assert.ok(c1.querySelector('#sidebar-bep-card').classList.contains('prep-impact-pulse'), 'Sidebar BEP card must pulse on price change');
  assert.equal(c1._innerHTMLWrites, 1, 'Cause-and-effect highlight must NOT rewrite outer container.innerHTML');

  // Hiring Budi Santoso immediately updates banner with Fixed Cost & BEP shift
  c1.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'hr').onclick();
  const hireBudi = mainCol.querySelectorAll('.hire-emp-btn').find((b) => b.dataset.emp === 'budi_magang');
  assert.ok(hireBudi);
  hireBudi.onclick();
  const hrImpactHtml = c1.querySelector('#prep-cause-effect-text').innerHTML;
  assert.ok(hrImpactHtml.includes('Budi Santoso') && hrImpactHtml.includes('Biaya Tetap') && hrImpactHtml.includes('BEP'), 'Hiring staff must explain Fixed Cost & BEP impact');

  // Supply tab renders FIFO & HPP Live tooltips
  c1.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'supply').onclick();
  assert.ok(mainCol.querySelector('[data-ba-term="fifo"]'), 'Supply tab must display FIFO tooltip');

  // Dismissing Day 1 guide hides it cleanly
  c1.querySelector('#btn-dismiss-guide').onclick();
  assert.equal(guide.classList.contains('hidden'), true);
  assert.equal(c1._innerHTMLWrites, 1);

  // 3) Day 2 Prep omits Day 1 onboarding guide
  const s2 = st.createInitialState('story');
  s2.day = 2;
  s2.dailyLedger = st.createDailyLedger(s2);
  const c2 = createMiniNode('div');
  prep.renderPrepScreen(c2, s2, { updateHud: () => {}, toast: () => {}, onOpenShop: () => {} });
  assert.equal(c2.querySelector('#prep-day1-guide'), null, 'Day 1 guide must not clutter Day 2+');

  // 4) Spotlight Guided Tutorial Geometry Solver (1024px & 1440px)
  for (const vp of [{ width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
    const targetRect = { left: 120, top: 180, width: 280, height: 190, right: 400, bottom: 370 };
    const lay = tutSpot.computeSpotlightLayout(targetRect, vp, { width: 330, height: 176 });
    assert.ok(lay.card.x >= 14 && lay.card.x + lay.card.w <= vp.width - 14, `Card X clipped at ${vp.width}px`);
    assert.ok(lay.card.y >= 14 && lay.card.y + 176 <= vp.height - 14, `Card Y clipped at ${vp.width}px`);
    const overlapX = Math.max(0, Math.min(lay.card.x + lay.card.w, lay.hole.x + lay.hole.w) - Math.max(lay.card.x, lay.hole.x));
    const overlapY = Math.max(0, Math.min(lay.card.y + 176, lay.hole.y + lay.hole.h) - Math.max(lay.card.y, lay.hole.y));
    assert.equal(overlapX * overlapY, 0, `Card must not cover spotlight hole at ${vp.width}px`);
    assert.ok(['down', 'up', 'left', 'right'].includes(lay.cursor.dir), 'Cursor direction must be valid');
  }

  // 5) Dashboard Day 1 Spotlight 4-Step Guided Tour, Progressive Disclosure, Live Tooltips & Replay
  localStorage.clear();
  tutSpot.closeActiveSpotlight('test_reset');
  const spotlightHost = createMiniNode('div');
  s1.dashboardTutorialDone = false;
  const dashRoot = createMiniNode('div');
  db.renderDashboardModal(dashRoot, s1, { spotlightMountRoot: spotlightHost });

  assert.equal(dashRoot.querySelectorAll('[data-core-metric]').length, 3, 'Day 1 Dashboard must highlight 3 core metric cards');
  assert.ok(dashRoot.querySelector('[data-tut-target="dash-laba"]'), 'Dashboard must expose stable target dash-laba');
  assert.ok(dashRoot.querySelector('[data-tut-target="dash-bep"]'), 'Dashboard must expose stable target dash-bep');
  assert.ok(dashRoot.querySelector('[data-tut-target="dash-kas"]'), 'Dashboard must expose stable target dash-kas');
  assert.ok(dashRoot.querySelector('#dash-advanced-summary'), 'Dashboard must expose stable target #dash-advanced-summary');

  const advWrapD1 = dashRoot.querySelector('#dash-advanced-wrap');
  assert.ok(advWrapD1 && !advWrapD1.open, 'Analisis Lengkap must be collapsed by default on Day 1');

  const solvTipEl = dashRoot.querySelector('[data-ba-term="solvabilitas"]');
  const bepTipEl = dashRoot.querySelector('[data-ba-term="bep"]');
  const marginTipEl = dashRoot.querySelector('[data-ba-term="margin_kontribusi"]');
  assert.ok(solvTipEl && solvTipEl.dataset.tooltip.includes('Hari ini:') && solvTipEl.dataset.tooltip.includes('Rp'), 'Solvabilitas tooltip must use live shop numbers');
  assert.ok(bepTipEl && bepTipEl.dataset.tooltip.includes('porsi'), 'BEP tooltip must use live shop numbers');
  assert.ok(marginTipEl && marginTipEl.dataset.tooltip.includes('Hari ini:'), 'Margin Kontribusi tooltip must use live shop numbers');

  // Verify Spotlight overlay active at 1/4 with SVG mask, pixel cursor, and click-blocker
  assert.equal(tutSpot.isSpotlightActive(), true, 'Day 1 Dashboard must auto-launch Spotlight Tutorial');
  const spotRoot = spotlightHost.querySelector('#tut-spotlight-root');
  assert.ok(spotRoot, 'Spotlight root must mount cleanly');
  assert.ok(spotRoot.querySelector('.tut-mask-hole'), 'Spotlight must render SVG mask cutout');
  assert.ok(spotRoot.querySelector('.tut-cursor-svg'), 'Spotlight must render custom SVG pointer cursor');
  assert.equal(spotRoot.querySelector('#tut-step-badge').textContent, '1/4');
  assert.ok(spotRoot.querySelector('#tut-card-title').textContent.includes('Laba / Rugi'));
  assert.equal(spotRoot.querySelector('.tut-blocker-center').style.pointerEvents, 'auto', 'Step 1 blocks stray clicks on target');

  // Navigate 1/4 -> 2/4 -> Kembali (1/4) -> 2/4 -> 3/4 -> 4/4 -> Selesai
  spotRoot.querySelector('#tut-btn-next').onclick();
  assert.equal(spotRoot.querySelector('#tut-step-badge').textContent, '2/4');
  assert.ok(spotRoot.querySelector('#tut-card-title').textContent.includes('BEP'));
  spotRoot.querySelector('#tut-btn-prev').onclick();
  assert.equal(spotRoot.querySelector('#tut-step-badge').textContent, '1/4');
  spotRoot.querySelector('#tut-btn-next').onclick();
  spotRoot.querySelector('#tut-btn-next').onclick();
  assert.equal(spotRoot.querySelector('#tut-step-badge').textContent, '3/4');
  assert.ok(spotRoot.querySelector('#tut-card-title').textContent.includes('Saldo Kas'));
  spotRoot.querySelector('#tut-btn-next').onclick();
  assert.equal(spotRoot.querySelector('#tut-step-badge').textContent, '4/4');
  assert.ok(spotRoot.querySelector('#tut-card-title').textContent.includes('Analisis Lengkap'));
  assert.equal(spotRoot.querySelector('.tut-blocker-center').style.pointerEvents, 'none', 'Step 4 allows clicking Analisis Lengkap directly');
  spotRoot.querySelector('#tut-btn-next').onclick();
  assert.equal(tutSpot.isSpotlightActive(), false, 'Finishing step 4/4 must close spotlight');
  assert.equal(spotlightHost.querySelector('#tut-spotlight-root'), null, 'Spotlight DOM must be removed on completion');
  assert.equal(s1.dashboardTutorialDone, true, 'Completing spotlight must persist dashboardTutorialDone = true');

  // Replay button ("Ulangi Tutorial") restarts at 1/4 and Skip ("Lewati") closes & saves
  dashRoot.querySelector('#btn-dash-replay-tut').onclick();
  assert.equal(s1.dashboardTutorialDone, false, 'Ulangi Tutorial must reset dashboardTutorialDone');
  assert.equal(tutSpot.isSpotlightActive(), true, 'Ulangi Tutorial must re-launch spotlight');
  assert.equal(spotlightHost.querySelector('#tut-step-badge').textContent, '1/4');
  spotlightHost.querySelector('#tut-btn-skip').onclick();
  assert.equal(tutSpot.isSpotlightActive(), false, 'Lewati must close spotlight');
  assert.equal(s1.dashboardTutorialDone, true, 'Lewati must mark dashboardTutorialDone = true');

  // Switching advanced tabs opens Analisis Lengkap and renders BCG & FIFO tooltips
  dashRoot.querySelectorAll('.ba-tab-btn').find((b) => b.dataset.btab === 'pnl').onclick();
  assert.ok(dashRoot.querySelector('[data-ba-term="matriks_bcg"]'), 'Dashboard PnL tab must show Matriks BCG tooltip');
  dashRoot.querySelectorAll('.ba-tab-btn').find((b) => b.dataset.btab === 'supply').onclick();
  assert.ok(dashRoot.querySelector('[data-ba-term="fifo"]'), 'Dashboard Supply tab must show FIFO tooltip');

  // Day 2 Dashboard: Analisis Lengkap open by default and no auto spotlight
  st.setTutorialDone(s2, 'dashboard', true);
  const dashRootD2 = createMiniNode('div');
  db.renderDashboardModal(dashRootD2, s2, { spotlightMountRoot: spotlightHost });
  assert.equal(tutSpot.isSpotlightActive(), false, 'Day 2 Dashboard must not auto-launch spotlight');
  assert.equal(dashRootD2.querySelector('#dash-advanced-wrap').open, true, 'Analisis Lengkap must be open by default on Day 2+');

  // 6) Nightly Report progressive disclosure: Day 1 collapsed + 4-step spotlight, Day 2 open
  const repD1 = createMiniNode('div');
  st.setTutorialDone(s1, 'dashboard', false);
  s1.dailyLedger.revenue = 620000;
  s1.dailyLedger.cogs = 210000;
  s1.dailyLedger.portionsSold = 24;
  s1.dailyLedger.opex = 95000;
  s1.dailyLedger.wages = 70000;
  s1.dailyLedger.netProfit = 245000;
  let nextDayCalled = false;
  db.renderNightlyReport(repD1, s1, () => { nextDayCalled = true; }, { spotlightMountRoot: spotlightHost });
  assert.equal(repD1.querySelectorAll('[data-core-metric]').length, 3, 'Nightly Report must highlight 3 core cards');
  assert.equal(tutSpot.isSpotlightActive(), true, 'Day 1 Nightly Report must auto-launch spotlight when not yet done');
  assert.equal(spotlightHost.querySelector('#tut-step-badge').textContent, '1/4');
  assert.equal(repD1.querySelector('#report-advanced-wrap').open, false, 'Day 1 Nightly Report Analisis Lengkap must start collapsed');
  assert.ok(repD1.querySelector('[data-ba-term="laba_rugi"]').dataset.tooltip.includes('Hari ini:'), 'Nightly Report Laba/Rugi tooltip must show live numbers');
  assert.ok(repD1.querySelector('[data-ba-term="opex"]').dataset.tooltip.includes('Rp'), 'Nightly Report OpEx tooltip must show live numbers');

  // Moving to next day closes any active spotlight cleanly
  repD1.querySelector('#btn-next-day').onclick();
  assert.equal(nextDayCalled, true);
  assert.equal(tutSpot.isSpotlightActive(), false, 'Advancing to next day must close spotlight cleanly');

  const repD2 = createMiniNode('div');
  s2.dailyLedger = st.createDailyLedger(s2);
  db.renderNightlyReport(repD2, s2, () => {}, { spotlightMountRoot: spotlightHost });
  assert.equal(tutSpot.isSpotlightActive(), false, 'Day 2+ Nightly Report must not auto-launch spotlight');
  assert.equal(repD2.querySelector('#report-advanced-wrap').open, true, 'Day 2+ Nightly Report Analisis Lengkap must be open by default');

  // 7) Centralized tutorialScripts.js copy rules + circle shape solver + 3 Prep tab Spotlight tours & ? Panduan
  const circleLayout = tutSpot.computeSpotlightLayout(
    { left: 900, top: 40, width: 42, height: 34 },
    { width: 1280, height: 720 },
    { width: 320, height: 170 },
    { shape: 'circle', padding: 6 }
  );
  assert.equal(circleLayout.hole.w, circleLayout.hole.h, 'Circle spotlight must form a perfect circle bounding box');
  assert.equal(circleLayout.hole.rx, Math.round(circleLayout.hole.w / 2));

  localStorage.clear();
  tutSpot.closeActiveSpotlight('prep_tour_reset');
  const sTour = st.createInitialState('story');
  sTour.dailyLedger = st.createDailyLedger(sTour);
  for (const key of ['prep_task', 'prep_market', 'prep_pricing', 'prep_strategy', 'prep_interior', 'prep_hr', 'prep_empire', 'ops_phase', 'dashboard']) {
    const steps = tutScripts.getTutorialSteps(key, { state: sTour, prefix: 'dash' });
    assert.ok(steps.length >= 3, `Tour ${key} must have at least 3 steps`);
    for (const step of steps) {
      for (const field of [step.title, step.subtitle, step.body]) {
        assert.ok(!String(field || '').includes('—'), `Tour ${key} must not contain em-dash`);
        assert.ok(!String(field || '').replace(/&amp;/g, '&').includes(';'), `Tour ${key} must not contain semicolon`);
      }
    }
  }

  const prepHost = createMiniNode('div');
  const prepStage = createMiniNode('div');
  prep.renderPrepScreen(prepStage, sTour, {
    updateHud: () => {},
    toast: () => {},
    onOpenShop: () => {},
    spotlightMountRoot: prepHost
  });

  // Tab 1 (batask): auto-launches prep_task (4 steps) with all stable data-tour selectors
  assert.equal(prepStage._innerHTMLWrites, 1, 'Prep shell must still only write innerHTML once');
  assert.ok(prepStage.querySelector('[data-tour="prep-tabs"]'));
  assert.ok(prepStage.querySelector('[data-tour="prep-task-card"]'));
  assert.ok(prepStage.querySelector('[data-tour="prep-sidebar"]'));
  assert.ok(prepStage.querySelector('[data-tour="prep-open-btn"]'));
  assert.equal(tutSpot.isSpotlightActive(), true, 'Opening batask first time must auto-launch prep_task tour');
  assert.equal(tutSpot.getActiveSpotlightController().getTourKey(), 'prep_task');
  assert.equal(prepHost.querySelector('#tut-step-badge').textContent, '1/4');
  // Complete all 4 steps of prep_task
  for (let i = 0; i < 4; i++) prepHost.querySelector('#tut-btn-next').onclick();
  assert.equal(tutSpot.isSpotlightActive(), false);
  assert.equal(sTour.tutorialProgress.prep_task, true);
  assert.equal(sTour.tutorialProgress.prep_market, false, 'Finishing prep_task must not mark prep_market done');

  // Tab 2 (supply): switching to supply auto-launches prep_market (4 steps, step 4 allows clicking #btn-auto-gap)
  prepStage.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'supply').onclick();
  assert.ok(prepStage.querySelector('[data-tour="market-news"]'));
  assert.ok(prepStage.querySelector('[data-tour="market-stock-badge"]'));
  assert.ok(prepStage.querySelector('[data-tour="market-stock-status"]'));
  assert.ok(prepStage.querySelector('[data-tour="market-trend"]'));
  assert.ok(prepStage.querySelector('[data-tour="market-buy-controls"]'));
  assert.ok(prepStage.querySelector('[data-tour="market-auto-gap"]'));
  assert.equal(tutSpot.isSpotlightActive(), true, 'First visit to supply must auto-launch prep_market tour');
  assert.equal(tutSpot.getActiveSpotlightController().getTourKey(), 'prep_market');
  assert.equal(prepHost.querySelector('#tut-step-badge').textContent, '1/4');
  prepHost.querySelector('#tut-btn-next').onclick();
  prepHost.querySelector('#tut-btn-next').onclick();
  prepHost.querySelector('#tut-btn-next').onclick();
  assert.equal(prepHost.querySelector('#tut-step-badge').textContent, '4/4');
  assert.equal(prepHost.querySelector('.tut-blocker-center').style.pointerEvents, 'none', 'Step 4 allows clicking Auto Forecast button');
  prepHost.querySelector('#tut-btn-next').onclick();
  assert.equal(sTour.tutorialProgress.prep_market, true);

  // Tab 3 (pricing): switching to pricing auto-launches prep_pricing (3 steps with live BEP numbers)
  prepStage.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'pricing').onclick();
  assert.ok(prepStage.querySelector('[data-tour="pricing-kpi-tiles"]'));
  assert.ok(prepStage.querySelector('[data-tour="pricing-ratio-legend"]'));
  assert.ok(prepStage.querySelector('[data-tour="pricing-ratio-track"]'));
  assert.ok(prepStage.querySelector('[data-tour="pricing-first-menu"]'));
  assert.equal(tutSpot.isSpotlightActive(), true, 'First visit to pricing must auto-launch prep_pricing tour');
  assert.equal(tutSpot.getActiveSpotlightController().getTourKey(), 'prep_pricing');
  assert.equal(prepHost.querySelector('#tut-step-badge').textContent, '1/3');
  assert.ok(prepHost.querySelector('#tut-card-body').innerHTML.includes('porsi'), 'Pricing step 1 must cite real shop BEP numbers');
  prepHost.querySelector('#tut-btn-skip').onclick();
  assert.equal(sTour.tutorialProgress.prep_pricing, true);

  // Revisiting batask must NOT auto-launch again; clicking ? Panduan replays it on demand
  prepStage.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'batask').onclick();
  assert.equal(tutSpot.isSpotlightActive(), false, 'Completed prep_task must not auto-launch again');
  const replayPrepBtn = prepStage.querySelector('#btn-prep-tour-replay');
  assert.ok(replayPrepBtn && replayPrepBtn.style.display !== 'none', '? Panduan button must be visible on batask');
  replayPrepBtn.onclick();
  assert.equal(tutSpot.isSpotlightActive(), true, 'Clicking ? Panduan must replay active tab tour');
  assert.equal(tutSpot.getActiveSpotlightController().getTourKey(), 'prep_task');

  // Tab 4 (strategy): switching closes prior spotlight & auto-launches prep_strategy (3 steps)
  prepStage.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'strategy').onclick();
  assert.ok(prepStage.querySelector('[data-tour="strategy-diag-bars"]'));
  assert.ok(prepStage.querySelector('[data-tour="strategy-decision-banner"]'));
  assert.ok(prepStage.querySelector('[data-tour="strategy-options"]'));
  assert.ok(prepStage.querySelector('[data-tour="strategy-detail"]'));
  assert.ok(prepStage.querySelector('[data-tour="strategy-policies"]'));
  assert.equal(tutSpot.isSpotlightActive(), true, 'First visit to strategy must auto-launch prep_strategy tour');
  assert.equal(tutSpot.getActiveSpotlightController().getTourKey(), 'prep_strategy');
  assert.equal(prepHost.querySelector('#tut-step-badge').textContent, '1/3');
  assert.ok(replayPrepBtn.style.display !== 'none', '? Panduan button must be visible on strategy');
  for (let i = 0; i < 3; i++) prepHost.querySelector('#tut-btn-next').onclick();
  assert.equal(sTour.tutorialProgress.prep_strategy, true);

  // Tab 5 (interior): auto-launches prep_interior (3 steps)
  prepStage.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'interior').onclick();
  assert.ok(prepStage.querySelector('[data-tour="interior-floorplan"]'));
  assert.ok(prepStage.querySelector('[data-tour="interior-auto-note"]'));
  assert.ok(prepStage.querySelector('[data-tour="interior-toolbar"]'));
  assert.ok(prepStage.querySelector('[data-tour="interior-pickup-btn"]'));
  assert.ok(prepStage.querySelector('[data-tour="interior-sell-btn"]'));
  assert.ok(prepStage.querySelector('[data-tour="interior-floor-catalog"]'));
  assert.equal(tutSpot.isSpotlightActive(), true, 'First visit to interior must auto-launch prep_interior tour');
  assert.equal(tutSpot.getActiveSpotlightController().getTourKey(), 'prep_interior');
  assert.equal(prepHost.querySelector('#tut-step-badge').textContent, '1/3');
  for (let i = 0; i < 3; i++) prepHost.querySelector('#tut-btn-next').onclick();
  assert.equal(sTour.tutorialProgress.prep_interior, true);

  // Tab 6 (hr): auto-launches prep_hr (3 steps)
  prepStage.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'hr').onclick();
  assert.ok(prepStage.querySelector('[data-tour="hr-shift-bar"]'));
  assert.ok(prepStage.querySelector('[data-tour="hr-active-card"]') || prepStage.querySelector('[data-tour="hr-active-body"]'));
  assert.ok(prepStage.querySelector('[data-tour="hr-candidates"]'));
  assert.equal(tutSpot.isSpotlightActive(), true, 'First visit to hr must auto-launch prep_hr tour');
  assert.equal(tutSpot.getActiveSpotlightController().getTourKey(), 'prep_hr');
  assert.equal(prepHost.querySelector('#tut-step-badge').textContent, '1/3');
  for (let i = 0; i < 3; i++) prepHost.querySelector('#tut-btn-next').onclick();
  assert.equal(sTour.tutorialProgress.prep_hr, true);

  // Tab 7 (empire): auto-launches prep_empire (3 steps) AND renders pixel icon (never literal "campus")
  prepStage.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'empire').onclick();
  assert.ok(prepStage.querySelector('[data-tour="empire-map-panel"]'));
  assert.ok(prepStage.querySelector('[data-tour="empire-bank-section"]'));
  assert.ok(prepStage.querySelector('[data-tour="empire-rd-supplier"]'));
  const empireDetailHtml = prepStage.querySelector('#empire-branch-detail').innerHTML;
  assert.ok(!empireDetailHtml.includes('>campus '), 'Branch header must render pixel icon HTML, never literal "campus" text');
  assert.ok(empireDetailHtml.includes('class="pixel-icon"'), 'Branch header must contain rendered pixel icon image');
  assert.equal(tutSpot.isSpotlightActive(), true, 'First visit to empire must auto-launch prep_empire tour');
  assert.equal(tutSpot.getActiveSpotlightController().getTourKey(), 'prep_empire');
  assert.equal(prepHost.querySelector('#tut-step-badge').textContent, '1/3');
  for (let i = 0; i < 3; i++) prepHost.querySelector('#tut-btn-next').onclick();
  assert.equal(sTour.tutorialProgress.prep_empire, true);

  // Clicking ? Panduan on empire replays prep_empire cleanly; switching back to strategy closes it
  replayPrepBtn.onclick();
  assert.equal(tutSpot.isSpotlightActive(), true);
  assert.equal(tutSpot.getActiveSpotlightController().getTourKey(), 'prep_empire');
  prepStage.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'strategy').onclick();
  assert.equal(tutSpot.isSpotlightActive(), false, 'Revisiting completed strategy tab must close prior spotlight and not re-trigger');
  assert.equal(prepStage._innerHTMLWrites, 1, 'All 7 Prep tab tours must preserve single outer innerHTML write');

  // 8) Ops Phase Spotlight (4 steps + canvasRect projection), Safe Pause/Resume Lock, Auto-Disable, Reset & Anti-Conflict Regression
  const projRect = tutSpot.projectCanvasSubRect(
    { left: 100, top: 80, width: 480, height: 290 },
    { x: 108, y: 210, w: 324, h: 216, logicalW: 960, logicalH: 580 }
  );
  assert.equal(Math.round(projRect.left), 154, 'canvasRect X must scale cleanly with CSS canvas width');
  assert.equal(Math.round(projRect.top), 185, 'canvasRect Y must scale cleanly with CSS canvas height');
  assert.equal(Math.round(projRect.width), 162);
  assert.equal(Math.round(projRect.height), 108);

  // OperationalSimulation safe pause lock: tutorial pause freezes shift clock & preserves manual pause
  const sOpsTut = st.createInitialState('story');
  sOpsTut.dailyLedger = st.createDailyLedger(sOpsTut);
  const opsSim = new OperationalSimulation(sOpsTut);
  const startMin = opsSim.gameMinutes;
  opsSim.acquirePause('tutorial');
  assert.equal(opsSim.paused, true);
  opsSim.update(0.05);
  opsSim.update(0.05);
  assert.equal(opsSim.gameMinutes, startMin, 'Tutorial pause must freeze operational shift clock');
  assert.equal(opsSim.customers.length, 0, 'Tutorial pause must not spawn/lose customers');
  // Adding manual pause lock keeps sim paused even after tutorial closes
  opsSim.acquirePause('manual');
  opsSim.releasePause('tutorial');
  assert.equal(opsSim.paused, true, 'Releasing tutorial pause must preserve active manual pause');
  opsSim.releasePause('manual');
  assert.equal(opsSim.paused, false);
  opsSim.update(0.05);
  assert.ok(opsSim.gameMinutes > startMin, 'Clock resumes once all pause locks are released');

  // Verify index.html Ops screen exposes all data-tour targets & ? Panduan button
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  for (const attr of ['data-tour="ops-clock"', 'data-tour="ops-speed-controls"', 'data-tour="ops-boost-btn"', 'id="btn-ops-tour-replay"']) {
    assert.ok(indexHtml.includes(attr), `index.html missing Ops tour hook: ${attr}`);
  }

  // Run ops_phase 4-step tour + "Matikan tur otomatis"
  const opsScope = createMiniNode('div');
  opsScope.innerHTML = `
    <div data-tour="ops-clock">06:30</div>
    <button data-tour="ops-boost-btn">Fokus</button>
    <div data-tour="ops-speed-controls">1x 2x 3x</div>
    <canvas id="kopitiam-canvas" width="960" height="580"></canvas>
  `;
  let opsPauseReleased = false;
  opsSim.acquirePause('tutorial');
  const opsCtrl = tutSpot.startSpotlightTutorial({
    tourKey: 'ops_phase',
    state: sOpsTut,
    steps: tutScripts.getTutorialSteps('ops_phase', { state: sOpsTut }),
    scope: opsScope,
    mountRoot: prepHost,
    autoLaunch: true,
    onComplete: () => st.setTutorialDone(sOpsTut, 'ops_phase', true),
    onSkip: () => st.setTutorialDone(sOpsTut, 'ops_phase', true),
    onClose: () => {
      opsSim.releasePause('tutorial');
      opsPauseReleased = true;
    }
  });
  assert.ok(opsCtrl && opsCtrl.getTotal() === 4, 'ops_phase tour must have 4 steps');
  assert.equal(prepHost.querySelector('#tut-step-badge').textContent, '1/4');
  prepHost.querySelector('#tut-btn-next').onclick();
  prepHost.querySelector('#tut-btn-next').onclick();
  prepHost.querySelector('#tut-btn-next').onclick();
  assert.equal(prepHost.querySelector('#tut-step-badge').textContent, '4/4');
  // Clicking "Matikan tur otomatis" disables all future auto tours & releases simulation pause
  prepHost.querySelector('#tut-btn-disable-all').onclick();
  assert.equal(tutSpot.isSpotlightActive(), false);
  assert.equal(opsPauseReleased, true, 'Closing ops_phase tour must release tutorial pause lock');
  assert.equal(opsSim.paused, false);
  assert.equal(st.isTutorialAutoDisabled(sOpsTut), true, 'Matikan tur otomatis must persist tutorialAutoDisabled = true');
  assert.equal(tutSpot.canAutoLaunchSpotlight({ state: sOpsTut }), false, 'Auto-launch must stay blocked when tutorialAutoDisabled is true');

  // Journal Modal: "Reset Semua Tutorial" & toggle auto-tutorial buttons work cleanly
  const jRoot = createMiniNode('div');
  st.setTutorialDone(sOpsTut, 'prep_task', true);
  jm.renderJournalModal(jRoot, sOpsTut, { toast: () => {} });
  assert.ok(jRoot.querySelector('#btn-journal-toggle-tut-auto'), 'Journal must show auto-tutorial toggle');
  assert.ok(jRoot.querySelector('#btn-journal-reset-tut'), 'Journal must show Reset Semua Tutorial button');
  jRoot.querySelector('#btn-journal-reset-tut').onclick();
  assert.equal(st.isTutorialAutoDisabled(sOpsTut), false, 'Reset Semua Tutorial must re-enable auto tutorials');
  assert.equal(sOpsTut.tutorialProgress.prep_task, false);
  assert.equal(sOpsTut.tutorialProgress.ops_phase, false);
  assert.equal(sOpsTut.tutorialProgress.dashboard, false);

  // Title Screen: "Reset Tutorial" button exists and resets saved progress
  const titleNode = createMiniNode('div');
  st.setTutorialDone(sOpsTut, 'ops_phase', true);
  st.saveGame(sOpsTut);
  scr.renderTitleScreen(titleNode, {
    onNewGame: () => {},
    onContinue: () => {},
    onOpenGallery: () => {},
    onOpenScoreboard: () => {},
    toast: () => {}
  });
  const homeResetTut = titleNode.querySelector('#btn-home-reset-tut');
  assert.ok(homeResetTut, 'Title screen must show Reset Tutorial button');
  homeResetTut.onclick();
  const afterHomeReset = st.loadGame();
  assert.equal(afterHomeReset.tutorialProgress.ops_phase, false, 'Title Reset Tutorial must clear saved tutorialProgress');

  // Guard anti-konflik modal & Cutscene Subuh: never overlap Minigame / Sidang Bank Hari 7 or #screen-story.active
  const origGetById = document.getElementById;
  const fakeOpenModal = createMiniNode('div', { id: 'modal-minigame', class: 'modal-backdrop' });
  const fakeActiveStory = createMiniNode('section', { id: 'screen-story', class: 'screen screen-story active' });
  document.getElementById = (id) => (id === 'modal-minigame' ? fakeOpenModal : origGetById(id));
  try {
    assert.equal(tutSpot.canAutoLaunchSpotlight({ state: sOpsTut }), false, 'Auto-launch guard must block when minigame / Day 7 duel modal is visible');
    const blocked = tutSpot.startSpotlightTutorial({
      tourKey: 'prep_task',
      state: sOpsTut,
      steps: tutScripts.getTutorialSteps('prep_task', { state: sOpsTut }),
      scope: prepStage,
      mountRoot: prepHost,
      autoLaunch: true
    });
    assert.equal(blocked, null, 'Auto-launch spotlight must be skipped while modal-minigame is open');
  } finally {
    document.getElementById = origGetById;
  }

  document.getElementById = (id) => (id === 'screen-story' ? fakeActiveStory : origGetById(id));
  try {
    assert.equal(tutSpot.canAutoLaunchSpotlight({ state: sOpsTut }), false, 'Auto-launch guard must block during Subuh Cutscene (#screen-story.active)');
  } finally {
    document.getElementById = origGetById;
  }
});

// ============================================================
// SUITE 8: Live Backend SQLite API (/api/health & /api/scores)
// ============================================================
function httpReq({ port, method = 'GET', reqPath = '/', body = null, headers = {} }) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: reqPath, headers, timeout: 4000 }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch {
          // non-json response
        }
        resolve({ status: res.statusCode, body: data, json });
      });
    });
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('HTTP timeout'));
    });
    if (body !== null) req.write(body);
    req.end();
  });
}

suite('Live Backend SQLite API (/api/health & /api/scores)', async () => {
  const testPort = 18088;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kohpitiam-test-'));
  const tmpDb = path.join(tmpDir, 'test_scores.db');
  const proc = spawn('python', ['server.py', String(testPort)], {
    cwd: ROOT_DIR,
    env: { ...process.env, KOHPITIAM_DB_PATH: tmpDb },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  try {
    // Wait until server responds to /api/health
    let health = null;
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 150));
      try {
        health = await httpReq({ port: testPort, reqPath: '/api/health' });
        if (health.status === 200) break;
      } catch {
        // retry while starting
      }
    }
    assert.ok(health && health.status === 200, 'server.py did not become ready');
    assert.equal(health.json.ok, true);
    assert.equal(health.json.db, 'sqlite');
    assert.ok(health.json.schemaVersion >= 1, 'schema_migrations version must be >= 1');
    assert.equal(health.json.totalScores, 0);

    // Valid score submission
    const validPayload = JSON.stringify({
      playerName: 'Tester BA',
      score: 14500,
      rank: 'S+', // spoofed rank must be normalized by server to canonical 'B'!
      rankTitle: 'FAKE TITLE',
      days: 7,
      served: 45,
      netProfit: 1800000,
      mgWins: 1,
      mgPlayed: 2,
      branches: 0,
      reason: 'retired'
    });
    const postOk = await httpReq({
      port: testPort,
      method: 'POST',
      reqPath: '/api/scores',
      body: validPayload,
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(validPayload) }
    });
    assert.equal(postOk.status, 201);
    assert.equal(postOk.json.ok, true);
    assert.equal(postOk.json.entry.rank, 'B', 'Server must derive canonical rank from verified score');
    assert.equal(postOk.json.entry.rankTitle, 'PEJUANG UMKM HANDAL');

    // Valid score generated directly by computeEndlessScore() (incl. high-rep Day 3 run)
    const highRepState = st.createInitialState('sandbox');
    highRepState.day = 3;
    highRepState.percaya = 30;
    highRepState.data = 25;
    highRepState.endlessMinigamesPlayed = 2;
    highRepState.endlessMinigamesWon = 2;
    highRepState.history = [
      { day: 1, served: 35, netProfit: 650000 },
      { day: 2, served: 42, netProfit: 820000 },
      { day: 3, served: 48, netProfit: 950000 }
    ];
    const computed = st.computeEndlessScore(highRepState);
    const computedPayload = JSON.stringify({
      playerName: 'Pro Analyst',
      score: computed.total,
      rank: computed.rank,
      rankTitle: computed.rankTitle,
      days: computed.daysSurvived,
      served: computed.totalServed,
      netProfit: computed.netProfit,
      mgWins: computed.mgWins,
      mgPlayed: computed.mgPlayed,
      branches: computed.branches,
      reason: 'retired'
    });
    const postComputed = await httpReq({
      port: testPort,
      method: 'POST',
      reqPath: '/api/scores',
      body: computedPayload,
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(computedPayload) }
    });
    assert.equal(postComputed.status, 201, 'Legitimate high-rep computeEndlessScore payload must be accepted');
    assert.equal(postComputed.json.entry.rank, computed.rank);

    // GET /api/scores?q=Tester
    const getList = await httpReq({ port: testPort, reqPath: '/api/scores?q=Tester' });
    assert.equal(getList.status, 200);
    assert.equal(getList.json.scores.length, 1);
    assert.equal(getList.json.scores[0].playerName, 'Tester BA');

    // Reject tampered impossible score (999M on day 1)
    const cheatPayload = JSON.stringify({
      playerName: 'Hacker',
      score: 999999999,
      days: 1,
      served: 5,
      netProfit: 50000,
      mgWins: 0,
      mgPlayed: 0,
      branches: 0,
      reason: 'bankrupt'
    });
    const postCheat = await httpReq({
      port: testPort,
      method: 'POST',
      reqPath: '/api/scores',
      body: cheatPayload,
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(cheatPayload) }
    });
    assert.equal(postCheat.status, 400);
    assert.equal(postCheat.json.ok, false);

    // Reject impossible branches (> 3) & mgWins > mgPlayed
    for (const badObj of [
      { playerName: 'BadBr', score: 1000, days: 1, served: 0, netProfit: 0, mgWins: 0, mgPlayed: 0, branches: 9, reason: 'bankrupt' },
      { playerName: 'BadMg', score: 2500, days: 2, served: 0, netProfit: 0, mgWins: 2, mgPlayed: 1, branches: 0, reason: 'bankrupt' },
      { playerName: '', score: 1000, days: 1, served: 0, netProfit: 0, mgWins: 0, mgPlayed: 0, branches: 0, reason: 'bankrupt' }
    ]) {
      const b = JSON.stringify(badObj);
      const r = await httpReq({
        port: testPort,
        method: 'POST',
        reqPath: '/api/scores',
        body: b,
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(b) }
      });
      assert.equal(r.status, 400);
    }

    // Reject oversized payload (> 4096 bytes) with 413
    const hugeBody = JSON.stringify({ playerName: 'Big', score: 1000, days: 1, pad: 'x'.repeat(5000) });
    const postHuge = await httpReq({
      port: testPort,
      method: 'POST',
      reqPath: '/api/scores',
      body: hugeBody,
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(hugeBody) }
    });
    assert.equal(postHuge.status, 413);

    // Reject malformed JSON with 400
    const badJson = '{broken json';
    const postBadJson = await httpReq({
      port: testPort,
      method: 'POST',
      reqPath: '/api/scores',
      body: badJson,
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(badJson) }
    });
    assert.equal(postBadJson.status, 400);

    // Static download of raw SQLite DB file must stay forbidden (403)
    const rawDbReq = await httpReq({ port: testPort, reqPath: '/data/kohpitiam_scores.db' });
    assert.equal(rawDbReq.status, 403);

    // Static serving audit for modular CSS, manifest & bank backdrop
    for (const staticPath of [
      '/index.html',
      '/css/base.css',
      '/css/layout.css',
      '/css/prep.css',
      '/css/ops.css',
      '/css/modals.css',
      '/css/minigames.css',
      '/assets/sprites/manifest.json',
      '/assets/art/bg_cutscene_bank.webp'
    ]) {
      const r = await httpReq({ port: testPort, reqPath: staticPath });
      assert.equal(r.status, 200, `Static asset must return 200 OK: ${staticPath}`);
    }
    const legacyCssReq = await httpReq({ port: testPort, reqPath: '/css/style.css' });
    assert.equal(legacyCssReq.status, 404, 'Removed legacy /css/style.css must return 404');

    // Full 1-Week Endless Mode Playthrough (Day 1..7) -> Live SQLite Submission
    const es = st.createInitialState('sandbox');
    es.placedFurniture.push({ uid: 'f_e2e_1', itemId: 'meja_marmer', col: 1, row: 0 });
    es.furnitureInventory.meja_marmer = 0;
    for (let d = 1; d <= 7; d++) {
      es.day = d;
      es.dayModifiers = {};
      st.rollDailyMarket(es);
      es.dailyLedger = st.createDailyLedger(es);
      const fc = st.calculateStockForecast(es);
      for (const ing of gd.INGREDIENTS) {
        const gap = Math.ceil(Math.max(0, (fc.needed[ing.id] || 12) - (es.stock[ing.id] || 0)));
        if (gap <= 0) continue;
        const unit = st.getIngredientUnitCost(es, ing.id);
        const qty = Math.min(gap, Math.floor(Math.max(0, es.kas - 200000) / Math.max(1, unit)));
        if (qty > 0) {
          st.recordCashTransaction(es, 'restock', -(qty * unit), `E2E Restok ${ing.id}`);
          es.stock[ing.id] = (es.stock[ing.id] || 0) + qty;
        }
      }
      const esim = new OperationalSimulation(es, {});
      esim.fastForwardToClose();
      st.applyEndOfDayClosing(es);
      if (d === 7) {
        assert.equal(es.dailyLedger.rentPaid, st.getEndlessWeeklyRent(7), 'Day 7 Endless must charge exact weekly rent');
      }
    }
    assert.equal(es.history.length, 7, '1-Week Endless must record 7 daily history entries');
    const endlessScore = st.computeEndlessScore(es);
    assert.ok(endlessScore.total > 0 && endlessScore.daysSurvived === 7);
    const e2ePayload = JSON.stringify({
      playerName: 'Playtest 1Minggu',
      score: endlessScore.total,
      rank: endlessScore.rank,
      rankTitle: endlessScore.rankTitle,
      days: endlessScore.daysSurvived,
      served: endlessScore.totalServed,
      netProfit: endlessScore.netProfit,
      mgWins: endlessScore.mgWins,
      mgPlayed: endlessScore.mgPlayed,
      branches: endlessScore.branches,
      reason: 'retired'
    });
    const postE2e = await httpReq({
      port: testPort,
      method: 'POST',
      reqPath: '/api/scores',
      body: e2ePayload,
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(e2ePayload) }
    });
    assert.equal(postE2e.status, 201, 'Real 1-Week Endless score must be accepted by SQLite backend');
    assert.equal(postE2e.json.entry.rank, endlessScore.rank);
    const fetchE2e = await httpReq({ port: testPort, reqPath: '/api/scores?q=Playtest' });
    assert.equal(fetchE2e.status, 200);
    assert.equal(fetchE2e.json.scores.length, 1);
    assert.equal(fetchE2e.json.scores[0].days, 7);
  } finally {
    proc.kill();
    await new Promise((r) => setTimeout(r, 250));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

// ============================================================
// SUITE 21: Full E2E Playtest (Story Day 1-7 & 4+ Distinct Ending Paths)
// ============================================================
suite('Full E2E Playtest (Story Day 1-7 & 4+ Distinct Ending Paths)', () => {
  const s = st.createInitialState('story');
  const storyChoices = {
    1: 'prune_menu',
    2: 'bundle_pagi',
    3: 'reject_darto',
    4: 'pay_siti',
    5: 'reject_bryan_check',
    6: 'hold_cash'
  };

  for (let d = 1; d <= 7; d++) {
    s.day = d;
    s.dayModifiers = {};
    s.baTaskChoice = null;
    s.baCaseChoice = null;
    st.rollDailyMarket(s);
    s.dailyLedger = st.createDailyLedger(s);

    // Cutscene script loads cleanly for every Story Day 1..7
    const script = cs.getCutsceneScript(d, 'story');
    assert.ok(script && Array.isArray(script.lines) && script.lines.length > 0, `Story Day ${d} cutscene missing`);

    // Mount Prep Phase, execute BA Task choice (Days 1-6) & auto-restock
    const prepNode = createMiniNode('div');
    prep.renderPrepScreen(prepNode, s, { updateHud: () => {}, toast: () => {}, onOpenShop: () => {} });
    if (storyChoices[d]) {
      const choiceBtn = prepNode.querySelectorAll('.ba-option-btn').find((b) => b.dataset.choice === storyChoices[d]);
      if (choiceBtn && !choiceBtn.disabled) choiceBtn.onclick();
    }
    const supplyTabBtn = prepNode.querySelectorAll('.prep-tab').find((b) => b.dataset.tab === 'supply');
    if (supplyTabBtn) supplyTabBtn.onclick();
    const autoGapBtn = prepNode.querySelector('#btn-auto-gap');
    if (autoGapBtn) autoGapBtn.onclick();

    // Run full operational shift via fastForwardToClose
    const sim = new OperationalSimulation(s, {});
    sim.fastForwardToClose();
    assert.ok(s.dailyLedger.servedCount > 0, `Story Day ${d} must serve real customers`);

    // Close day & assert exact Waterfall / Ledger reconciliation on every single day!
    st.applyEndOfDayClosing(s);
    const wf = db.buildCashWaterfallSteps(s, s.dailyLedger);
    const netBar = wf[wf.length - 1];
    assert.equal(netBar.val, s.kas - s.dailyLedger.kasStart, `Day ${d} Waterfall final bar must match exact kas delta`);
    assert.ok(Number.isFinite(s.kas) && !Number.isNaN(s.kas));
    for (const ing of gd.INGREDIENTS) {
      assert.ok((s.stock[ing.id] || 0) >= 0, `Day ${d} stock must never go negative (${ing.id})`);
    }

    // Mount Nightly Report cleanly
    const repNode = createMiniNode('div');
    db.renderNightlyReport(repNode, s, () => {});
    assert.ok(repNode.innerHTML.length > 100);
  }
  assert.equal(s.history.length, 7, 'Full Story playthrough must complete 7 full days');
  s.minigameResults.day7_duel = true;
  const storyEnd = ed.evaluateEnding(s);
  assert.ok(storyEnd && ed.ENDINGS[storyEnd.id], 'Day 7 must evaluate to a valid ending');
  const endNode = createMiniNode('div');
  scr.renderEndingScreen(endNode, s, storyEnd, { onRestart: () => {}, onStartSandbox: () => {}, onGallery: () => {} });
  assert.ok(endNode.innerHTML.includes(storyEnd.name));

  // Verify 4+ distinct Ending paths via real state transitions:
  // Path 1: True Good Ending (E1) — clean net cash >= 5jt, 0 debt, high percaya & data
  const pGood = st.createInitialState('story');
  pGood.day = 7;
  pGood.dailyLedger = st.createDailyLedger(pGood);
  st.recordCashTransaction(pGood, 'revenue', 3000000, 'Clean profit');
  pGood.percaya = 10;
  pGood.data = 8;
  pGood.minigameResults = { day3_ormas: true, day7_duel: true };
  assert.equal(ed.evaluateEnding(pGood).id, 1, 'Path 1 must reach Ending 1 (True Good)');

  // Path 2: High-Debt Solvency Block — gross kas >= 5jt ONLY via bank loans -> blocked from Ending 1!
  const pDebt = st.createInitialState('story');
  pDebt.day = 7;
  pDebt.dailyLedger = st.createDailyLedger(pDebt);
  pDebt.percaya = 10;
  pDebt.data = 8;
  pDebt.minigameResults = { day3_ormas: true, day7_duel: true };
  st.takeBankLoan(pDebt, gd.LOAN_PRODUCTS[1]); // +2.5jt gross kas & +2.5jt debt (net cash stays ~3.1jt < 5jt)
  assert.ok(pDebt.kas >= gd.BANK_TARGET_KAS, 'Gross kas exceeds 5jt via loan');
  assert.ok(pDebt.kas - st.getTotalBankDebt(pDebt) < gd.BANK_TARGET_KAS, 'Net cash stays below 5jt');
  const debtEnd = ed.evaluateEnding(pDebt).id;
  assert.notEqual(debtEnd, 1, 'High bank debt must block True Good Ending 1');
  assert.ok(debtEnd === 7 || debtEnd === 8, `High debt with high rep/data must land on Ending 7 or 8 (got ${debtEnd})`);

  // Path 3: Negative Percaya (< 0) Path -> Ending 4 (Ruthless Tycoon) without zero-floor clamp!
  const pNeg = st.createInitialState('story');
  pNeg.day = 7;
  pNeg.dailyLedger = st.createDailyLedger(pNeg);
  st.recordCashTransaction(pNeg, 'revenue', 3500000, 'Exploitative profit');
  pNeg.percaya = 1;
  pNeg.flags.usedCheapIngredients = true;
  pNeg.flags.cutStaffWage = true;
  const negSim = new OperationalSimulation(pNeg, {});
  negSim.failCustomer({ isVip: true, vipData: { shortName: 'VIP 1' }, x: 200, y: 260, state: 'queue', queueSlot: 0 });
  negSim.failCustomer({ isVip: true, vipData: { shortName: 'VIP 2' }, x: 200, y: 260, state: 'queue', queueSlot: 0 });
  assert.ok(pNeg.percaya < 0, 'Failing VIPs from low percaya must allow negative percaya (< 0)');
  pNeg.minigameResults = { day7_duel: true };
  assert.equal(ed.evaluateEnding(pNeg).id, 4, 'Negative percaya + high cash must reach Ending 4 (Ruthless Tycoon)');

  // Path 4: Franchise (E6) & Failed Day 7 Bank Duel (E10 & E11)
  const pFran = st.createInitialState('story');
  pFran.day = 7;
  pFran.dailyLedger = st.createDailyLedger(pFran);
  st.recordCashTransaction(pFran, 'revenue', 3000000, 'Profit');
  pFran.data = 8;
  pFran.flags.tookFranchiseLoan = true;
  pFran.minigameResults = { day7_duel: true };
  assert.equal(ed.evaluateEnding(pFran).id, 6, 'Franchise loan path must reach Ending 6');

  const pFailHigh = st.createInitialState('story');
  pFailHigh.day = 7;
  pFailHigh.dailyLedger = st.createDailyLedger(pFailHigh);
  st.recordCashTransaction(pFailHigh, 'revenue', 3000000, 'Profit');
  pFailHigh.minigameResults = { day7_duel: false };
  assert.equal(ed.evaluateEnding(pFailHigh).id, 10, 'Failed Day 7 Duel with net cash >= 5jt must lock to Ending 10');

  const pFailLow = st.createInitialState('story');
  pFailLow.day = 7;
  pFailLow.dailyLedger = st.createDailyLedger(pFailLow);
  pFailLow.minigameResults = { day7_duel: false };
  assert.equal(ed.evaluateEnding(pFailLow).id, 11, 'Failed Day 7 Duel with net cash < 5jt must lock to Ending 11');

  if (typeof sfx.stopBgm === 'function') sfx.stopBgm();
});

// ============================================================
// SUITE 22: ASFTU Cutscene Engine (Letterbox, 3-Layer Parallax, Multi-State Portraits, Key CG & Audio Sync)
// ============================================================
suite('ASFTU Cutscene Engine (Letterbox, 3-Layer Parallax, Multi-State Portraits, Key CG & Audio Sync)', () => {
  // 1) Letterbox resolution presets (Bank Hari 7 -> intense, Key CG -> cg, casual -> subtle/none)
  assert.equal(cs.resolveLetterboxHeight({ keyCg: 'cg_day1_opening' }, {}, 'kopitiam_dawn'), cs.LETTERBOX_PRESETS.cg);
  assert.equal(cs.resolveLetterboxHeight({ shot: 'spotlight' }, {}, 'bank_office'), cs.LETTERBOX_PRESETS.intense);
  assert.equal(cs.resolveLetterboxHeight({ letterbox: 'none' }, {}, 'street_front'), 0);
  assert.equal(cs.resolveLetterboxHeight({ shot: 'wide' }, { cinematicLetterbox: 'cinema' }, 'kopitiam_dawn'), cs.LETTERBOX_PRESETS.cinema);

  // 2) Lip-sync vowel vs consonant vs punctuation mapping + emotion normalization
  assert.equal(cs.getMouthOpenForChar('a'), 2, 'Vowels must open mouth wide (state 2)');
  assert.equal(cs.getMouthOpenForChar('O'), 2, 'Uppercase vowels must open mouth wide (state 2)');
  assert.equal(cs.getMouthOpenForChar('k'), 1, 'Consonants must half-open mouth (state 1)');
  assert.equal(cs.getMouthOpenForChar(' '), 0, 'Spaces must close mouth (state 0)');
  assert.equal(cs.getMouthOpenForChar('—'), 0, 'Em-dash punctuation must close mouth (state 0)');

  assert.equal(atlas.normalizeEmotion('worried'), 'sad', 'Legacy worried emotion maps cleanly to sad');
  assert.equal(atlas.normalizeEmotion('shock'), 'shock');
  assert.equal(atlas.normalizeEmotion('smug'), 'smug');
  assert.equal(atlas.normalizeEmotion('unknown_mood'), 'neutral');

  // 3) Day 1, Day 3, Day 7 & day7_pre_duel scripts carry Key CG slots, transitions, beat pauses & gavel SFX
  const d1 = cs.getCutsceneScript(1, 'story');
  assert.equal(d1.lines[0].keyCg, 'cg_day1_opening', 'Day 1 must open with Key CG slot cg_day1_opening');
  assert.ok(d1.lines.some((l) => l.moodFrom === 'morning' && l.mood === 'sunset'), 'Day 1 must include morning -> sunset color transition');
  assert.ok(d1.lines.some((l) => l.beatPauseMs >= 300 && l.beatPauseMs <= 800), 'Day 1 must include dramatic beat pause');

  const d3 = cs.getCutsceneScript(3, 'story');
  assert.equal(d3.lines[0].keyCg, 'cg_day3_ormas', 'Day 3 must include Key CG slot cg_day3_ormas');

  const d7Pre = cs.getCutsceneScript('day7_pre_duel', 'story');
  assert.equal(d7Pre.lines[0].keyCg, 'cg_day7_bank', 'Day 7 pre-duel must include Key CG slot cg_day7_bank');
  assert.equal(d7Pre.lines[0].sfxEvent, 'gavel', 'Day 7 pre-duel must trigger courtroom gavel SFX');
  assert.equal(d7Pre.cinematicLetterbox, 'intense', 'Day 7 pre-duel must default to intense letterbox');

  // 4) Optional 3-layer parallax, Key CG, multi-state portrait sheet & cutout states manifest registration + fallback
  const beforeLayers = atlas.getSceneLayers('kopitiam_dawn');
  assert.equal(beforeLayers.sky, null, 'Unregistered optional sky layer must stay null (zero-404)');
  assert.equal(atlas.getKeyCgImage('cg_day1_opening'), null, 'Unregistered Key CG must return null for fallback rendering');

  // Render composed fallback Key CG & 3-layer backdrop with mood interpolation without throwing
  const mockCtx = createCanvasCtxMock();
  cinema.drawCinemaBackdrop(mockCtx, 960, 540, 'bg_dawn', {
    sceneId: 'kopitiam_dawn',
    moodFrom: 'morning',
    mood: 'sunset',
    moodBlend: 0.45,
    panX: 32,
    t: 1.5
  });
  cinema.drawForegroundParallax(mockCtx, 960, 540, 'street_front', 32, 1.5);
  cinema.drawForegroundParallax(mockCtx, 960, 540, 'bank_office', -20, 1.5);
  const usedRealCg = cinema.drawKeyCgFrame(mockCtx, 960, 540, 'cg_day7_bank', { progress: 0.4, t: 2.0 });
  assert.equal(usedRealCg, false, 'drawKeyCgFrame must use composed fallback when custom CG file is absent');
  cinema.drawCinemaTransition(mockCtx, 960, 540, 'dip_to_black', 0.5, null);
  cinema.drawCinemaTransition(mockCtx, 960, 540, 'slash_wipe', 0.4, null);

  // Register optional layers, Key CG, portrait sheet & cutout states via manifest and verify activation
  const prevImage = globalThis.Image;
  globalThis.Image = class MockImg {
    constructor() { this.complete = true; this.naturalWidth = 256; this.naturalHeight = 384; }
  };
  try {
    const regStats = sprites.applySpriteManifest({
      art: {
        layers: {
          kopitiam_dawn: {
            sky: './assets/art/layers/kopitiam_dawn_sky.png',
            mid: './assets/art/layers/kopitiam_dawn_mid.png',
            fg: './assets/art/layers/kopitiam_dawn_fg.png'
          }
        },
        keyCgs: {
          cg_day7_bank: './assets/art/cg/cg_day7_bank.webp'
        },
        portraitSheets: {
          awen: { src: './assets/art/portraits/portrait_awen_sheet.png', cols: 4, rows: 6 }
        },
        cutoutStates: {
          awen: { shock: './assets/art/cutouts/cutout_awen_shock.png' }
        }
      }
    });
    assert.equal(regStats.layers, 3, 'All 3 parallax layers must register');
    assert.equal(regStats.keyCgs, 1, 'Key CG must register');
    assert.equal(regStats.portraitSheets, 1, 'Multi-state portrait sheet must register');
    assert.equal(regStats.cutoutStates, 1, 'Expression cutout state must register');

    const loadedLayers = atlas.getSceneLayers('kopitiam_dawn');
    assert.ok(loadedLayers.sky && loadedLayers.mid && loadedLayers.fg, 'All 3 parallax layers must resolve when loaded');
    assert.ok(atlas.getKeyCgImage('cg_day7_bank'), 'Registered Key CG must resolve when loaded');
    assert.ok(atlas.getPortraitSheet('awen'), 'Registered portrait sheet must resolve when loaded');
    assert.ok(sprites.getStudioCutout('awen', 'shock'), 'Expression cutout must resolve when loaded');

    // Render portrait sheet with blink & vowel mouthOpen without throwing
    const mockPortCanvas = { width: 128, height: 128, getContext: () => createCanvasCtxMock() };
    atlas.drawExpressivePortrait(mockPortCanvas, 'awen', 'shock', true, false, { t: 1.0, mouthOpen: 2 });
    atlas.drawExpressivePortrait(mockPortCanvas, 'awen', 'happy', false, true, { t: 1.2, mouthOpen: 0 });
    const drewLoadedCg = cinema.drawKeyCgFrame(mockCtx, 960, 540, 'cg_day7_bank', { progress: 0.5, t: 2.0 });
    assert.equal(drewLoadedCg, true, 'drawKeyCgFrame must render custom Key CG image once loaded');
  } finally {
    delete atlas.LOADED_LAYERS.kopitiam_dawn;
    delete atlas.LOADED_KEY_CGS.cg_day7_bank;
    delete atlas.LOADED_PORTRAIT_SHEETS.awen;
    delete sprites.LOADED_CUTOUT_STATES.awen;
    globalThis.Image = prevImage;
  }

  // 5) New cinematic SFX & BGM ducking methods execute cleanly on SoundEngine
  const cineEng = new SoundEngine();
  cineEng.muted = false;
  let rampCalls = 0;
  const mkParam = (v = 1) => ({
    value: v,
    setValueAtTime(val) { this.value = val; },
    linearRampToValueAtTime(val) { this.value = val; rampCalls++; },
    exponentialRampToValueAtTime(val) { this.value = val; },
    cancelScheduledValues() {}
  });
  cineEng.ctx = {
    currentTime: 2.0,
    sampleRate: 44100,
    state: 'running',
    destination: { connect() {} },
    createGain: () => ({ gain: mkParam(1), connect() {}, disconnect() {} }),
    createOscillator: () => ({ type: 'sine', frequency: mkParam(440), connect() {}, start() {}, stop() {} }),
    createBiquadFilter: () => ({ type: 'lowpass', frequency: mkParam(1000), Q: mkParam(1), gain: mkParam(0), connect() {} }),
    createBuffer: (c, l) => ({ getChannelData: () => new Float32Array(l) }),
    createBufferSource: () => ({ buffer: null, connect() {}, start() {}, stop() {} })
  };
  cineEng.initAudioGraph(cineEng.ctx);
  cineEng.duckBgm(0.32, 0.5, 0.4);
  assert.ok(rampCalls >= 3, 'duckBgm must schedule smooth fade-down, hold, and restore ramps');
  cineEng.cutsceneTransition('cross_dissolve');
  cineEng.cutsceneTransition('dip_to_black');
  cineEng.cutsceneTransition('slash_wipe');
  cineEng.beatPauseSting('dramatic');
  cineEng.gavelSlam();
  cineEng.impactHit();
  cineEng.cgReveal();
});

// ============================================================
// SUITE 23: Gameplay Visual Cohesion (Crisp Pixel, 06:30-17:00 Lighting, Stepped Chibi & Pixel Icon Atlas)
// ============================================================
suite('Gameplay Visual Cohesion (Crisp Pixel, 06:30-17:00 Lighting, Stepped Chibi & Pixel Icon Atlas)', () => {
  // 1) Dynamic 06:30-17:00 lighting cycle & weather lantern glow
  const morningL = kopitiam.getShopLightingState(7.5, 'normal');
  const noonL = kopitiam.getShopLightingState(12.0, 'normal');
  const goldenL = kopitiam.getShopLightingState(16.2, 'normal');
  const rainL = kopitiam.getShopLightingState(10.0, 'rain');

  assert.ok(morningL.morningRayAlpha > 0.1, 'Morning (07:30) must cast warm golden window rays');
  assert.equal(morningL.sunsetAlpha, 0, 'Morning must not have sunset wash');
  assert.ok(goldenL.sunsetAlpha > 0.14, 'Late afternoon (16:12) must cast golden-hour orange wash');
  assert.ok(goldenL.lanternGlow > noonL.lanternGlow + 0.2, 'Hanging lanterns must glow brighter in golden hour');
  assert.ok(rainL.lanternGlow > noonL.lanternGlow + 0.25, 'Hanging lanterns must glow brighter during rainy/cloudy weather');
  assert.ok(goldenL.shadowOffsetX > morningL.shadowOffsetX, 'Drop shadow angle must shift across 06:30 -> 17:00');

  // 2) Stepped 4-frame chibi walk cycle & crisp rendering without throwing
  assert.equal(atlas.getSteppedWalkFrame(0, false), 0);
  assert.equal(atlas.getSteppedWalkFrame(5.5, true), 0, 'Seated characters must stay on frame 0');
  const seenFrames = new Set([0, 0.8, 1.5, 2.2, 3.0].map((p) => atlas.getSteppedWalkFrame(p, false)));
  assert.ok(seenFrames.size >= 3, 'Stepped walk cycle must step cleanly through discrete frames 0..3');

  const ctxMock = createCanvasCtxMock();
  ctxMock.canvas = { width: 960, height: 580 };
  for (const personaId of ['awen', 'pakhok', 'bryan_rival', 'vip_windah', 'vip_miawaug', 'ojol', 'engkong']) {
    atlas.drawDetailedCharacter(ctxMock, 240, 320, { personaId, walkPhase: 1.8, carryingCup: true, holdingLiveCam: personaId.startsWith('vip_') });
  }

  // 3) Pixel UI Icon Atlas coverage + emoji cleanup verification in index.html & cityMapCanvas.js
  assert.ok(atlas.PIXEL_UI_ICON_IDS.length >= 38, 'Pixel UI icon atlas must cover all HUD/Ops/Prep/CityMap icons');
  assert.equal(atlas.mapEmojiToPixelIcon('☕'), 'coffee');
  assert.equal(atlas.mapEmojiToPixelIcon('💢'), 'anger');
  assert.equal(atlas.mapEmojiToPixelIcon('📸'), 'camera');

  const htmlSrc = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const citySrc = fs.readFileSync(path.join(ROOT_DIR, 'js/render/cityMapCanvas.js'), 'utf8');
  const kopSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/render/kopitiamCanvas.js'), 'utf8');
  const rawEmojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  assert.equal(rawEmojiRe.test(htmlSrc), false, 'index.html must be free of raw OS emojis');
  assert.equal(rawEmojiRe.test(citySrc), false, 'cityMapCanvas.js must be free of raw OS emojis');
  assert.ok(kopSrc.includes('ctx.imageSmoothingEnabled = false'), 'kopitiamCanvas.js must enforce crisp pixel rendering');
  assert.ok(citySrc.includes('ctx.imageSmoothingEnabled = false'), 'cityMapCanvas.js must enforce crisp pixel rendering');

  // 4) Full renderKopitiamScene smoke test across morning, sunset & rain with weather particles
  const stSmoke = st.createInitialState('story');
  const fx = kopitiam.createWeatherParticles();
  kopitiam.renderKopitiamScene(ctxMock, stSmoke, { gameMinutes: 7.5 * 60, tables: [true, false, false, false], tableCoins: [5000], customers: [], staffActors: [], popups: [], confetti: [] }, 2.0, fx);
  kopitiam.renderKopitiamScene(ctxMock, stSmoke, { gameMinutes: 16.3 * 60, tables: [true, true, false, false], tableCoins: [0], customers: [], staffActors: [], popups: [], confetti: [] }, 4.5, fx);
  stSmoke.day = 3; // Rainy storm day
  kopitiam.renderKopitiamScene(ctxMock, stSmoke, { gameMinutes: 11.0 * 60, tables: [true, false, false, false], tableCoins: [0], customers: [], staffActors: [], popups: [], confetti: [] }, 6.0, fx);
});

// ============================================================
// SUITE 25: Typography Readability, HiDPI Charts, Gauge Layout & Pak Hok Visibility
// ============================================================
suite('Typography Readability, HiDPI Charts, Gauge Layout & Pak Hok Visibility', () => {
  const dashSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/dashboard.js'), 'utf8');
  const kopSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/render/kopitiamCanvas.js'), 'utf8');
  const baseCss = fs.readFileSync(path.join(ROOT_DIR, 'css/base.css'), 'utf8');
  const modalsCss = fs.readFileSync(path.join(ROOT_DIR, 'css/modals.css'), 'utf8');

  // 1) Dashboard charts use HiDPI helper, wrapChartLabel (zero .slice(0, 11) truncation), and external gauge readouts
  assert.equal(dashSrc.includes('.slice(0, 11)'), false, 'dashboard.js must not mid-word truncate menu names with .slice(0, 11)');
  assert.ok(typeof db.setupHiDpiCanvas === 'function', 'dashboard.js must export setupHiDpiCanvas');
  assert.ok(typeof db.wrapChartLabel === 'function', 'dashboard.js must export wrapChartLabel');
  assert.ok(dashSrc.includes('vis-gauge-readout'), 'Gauge cards must display long Rp values cleanly outside the arc');
  assert.ok(modalsCss.includes('.vis-gauge-readout'), 'modals.css must style .vis-gauge-readout');

  const wrappedPisang = db.wrapChartLabel('Pisang Goreng Kaya', 11, 2);
  assert.equal(wrappedPisang.length, 2, 'Long menu names must wrap onto 2 clean lines');
  assert.ok(wrappedPisang.join(' ').includes('Pisang Goreng'), 'Wrapped label must preserve full words without cutting "Pisang Gore"');
  const wrappedOpex = db.wrapChartLabel('OpEx/Sewa', 8, 2);
  assert.equal(wrappedOpex.length, 2, 'Slash-separated axis labels must wrap cleanly onto 2 lines when narrow');

  // 2) Offline-safe font stacks & readable badge typography
  assert.ok(baseCss.includes("'Segoe UI'") && baseCss.includes("'Consolas'"), 'base.css must include offline-safe local system font fallbacks');
  assert.ok(baseCss.includes('font-variant-numeric: tabular-nums'), 'base.css .mono must enforce tabular-nums');

  // 3) Pak Hok & Awen raised cleanly above counter front re-stamp (y=198/200)
  assert.ok(layout.PAKHOK_POS.y <= 212, `PAKHOK_POS.y (${layout.PAKHOK_POS.y}) must be <= 212 so Pak Hok's face clears the y=198 cashier counter`);
  assert.ok(layout.AWEN_POS.y <= 214, `AWEN_POS.y (${layout.AWEN_POS.y}) must be <= 214 so Awen sits clearly above the left counter`);
  assert.ok(layout.STAFF_SPOTS[0].y <= 214 && layout.STAFF_SPOTS[1].y <= 212, 'Counter staff spots 0 and 1 must align above counters');

  // 4) Kopitiam canvas uses DPR scaling and has zero tiny 7.5px/8.5px/9px labels
  assert.ok(kopSrc.includes('window.devicePixelRatio'), 'kopitiamCanvas.js must support HiDPI devicePixelRatio scaling');
  assert.equal(/bold\s+(7\.5|8\.5|9)px/.test(kopSrc), false, 'kopitiamCanvas.js must not use blurry sub-10px canvas label fonts');
});

// ============================================================
// SUITE 26: Minigame Pixel Art Visual Kit, Game Feel, Audio SFX Hooks & Rule Sync
// ============================================================
suite('Minigame Pixel Art Visual Kit, Game Feel, Audio SFX Hooks & Rule Sync', () => {
  // 1) Registry & Metadata completeness (12 modules, 0 raw OS emojis in ENDLESS_MINIGAME_POOL)
  const regKeys = Object.keys(mg.MINIGAME_REGISTRY).sort();
  const metaKeys = Object.keys(mg.MINIGAME_META).sort();
  assert.equal(regKeys.length, 12, 'MINIGAME_REGISTRY must register all 12 minigames');
  assert.deepEqual(metaKeys, regKeys, 'MINIGAME_META must cover every registered minigame 1-to-1');

  const rawEmojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  for (const item of mg.ENDLESS_MINIGAME_POOL) {
    assert.ok(mgKit.MINIGAME_PIXEL_ICON_IDS.includes(item.iconId), `ENDLESS_MINIGAME_POOL.${item.id} iconId must be a valid pixel icon`);
    assert.equal(rawEmojiRe.test(item.title), false, `ENDLESS_MINIGAME_POOL.${item.id} title must not use raw OS emojis`);
    assert.ok(typeof item.desc === 'string' && item.desc.length > 10, `ENDLESS_MINIGAME_POOL.${item.id} must have a dynamic desc`);
  }

  // 2) Palette lock, warm outline & offscreen layer cache
  assert.equal(mgKit.WARM_OUTLINE.primary, '#2A1A14', 'Master outline must be warm espresso #2A1A14');
  for (const mood of ['dawn', 'morning', 'golden', 'night', 'bank']) {
    assert.ok(mgKit.MG_PALETTES[mood], `Missing locked mood palette: ${mood}`);
  }
  assert.equal(mgKit.snapPx(12.7), 13);
  assert.equal(mgKit.snapPx(13.2, 2), 14);

  const cache = mgKit.createLayerCache();
  let bakeCalls = 0;
  const c1 = cache.getOrBake('wood_bg', 410, 215, (ctx, w, h) => {
    bakeCalls++;
    mgKit.drawWoodGrainTexture(ctx, 0, 0, w, h);
    mgKit.drawOrderedDither(ctx, 0, 0, w, 24, '#2A1A14', 0.35, 2);
  });
  const c2 = cache.getOrBake('wood_bg', 410, 215, () => {
    bakeCalls++;
  });
  assert.ok(c1 && c1 === c2, 'Layer cache must return identical cached canvas instance');
  assert.equal(bakeCalls, 1, 'Layer cache must bake heavy procedural textures only once');

  // 3) Procedural textures + 3-layer scene + diegetic canvas HUD + custom pixel icons smoke test
  const fakeCanvas = { width: 0, height: 0, getContext: () => createCanvasCtxMock() };
  const scene = mgKit.createThreeLayerScene(fakeCanvas, 820, 430, 'dawn');
  const feel = mgKit.createGameFeelEngine();

  let anticipationFired = false;
  feel.scheduleAnticipation(50, () => { anticipationFired = true; });
  feel.triggerHitstop(60);
  feel.triggerDirectionalShake(8, -3, 0.2);
  feel.triggerSquash('hero', 1.25, 0.78, 0.2);
  feel.spawnParticles(180, 140, 'spark', 12);
  feel.spawnFloatNumber(180, 120, '+100', '#FAD4A6');

  const simDtFrozen = feel.step(0.03); // 30ms < 60ms hitstop -> simDt must be 0
  assert.equal(simDtFrozen, 0, 'step() must return 0 simDt while hitstop is active');
  assert.equal(anticipationFired, false, 'anticipation must not fire before delay completes');
  const shake1 = feel.getShakeOffset();
  assert.ok(Math.abs(shake1.x) > 0 || Math.abs(shake1.y) > 0, 'directional shake must return non-zero offset');

  const simDtResumed = feel.step(0.05); // total 80ms -> hitstop ended & anticipation fired
  assert.ok(simDtResumed > 0, 'step() must resume simDt once hitstop finishes');
  assert.equal(anticipationFired, true, 'anticipation callback must fire once delay completes');
  const sq = feel.sampleSquash('hero');
  assert.ok(sq.sx > 0.5 && sq.sy > 0.5, 'sampleSquash must return valid elastic scale factors');

  scene.render(1.25, {
    feel,
    atmosphere: { godRays: true, rain: true, steam: true, bokeh: true, dust: true, lanterns: [{ x: 120, y: 60, r: 50 }], criticalIntensity: 0.75 },
    drawBg: (ctx, W, H) => {
      mgKit.drawKopitiamTilesTexture(ctx, 0, 0, W / 2, H / 2);
      mgKit.drawWetAsphaltTexture(ctx, W / 2, 0, W / 2, H / 2);
      mgKit.drawAgedLedgerPaperTexture(ctx, 0, H / 2, W, H / 2);
    },
    drawEntities: (ctx) => {
      mgKit.drawContactShadow(ctx, 240, 260, 22, 7, 'dawn');
      mgKit.drawWarmPixelFrame(ctx, 180, 180, 120, 60);
      mgKit.drawMinigamePixelIcon(ctx, 'scissors', 240, 210, 20);
      mgKit.drawMinigamePixelIcon(ctx, 'gavel', 280, 210, 20);
    },
    drawFg: (ctx) => {
      mgKit.drawDiegeticTimerBar(ctx, 20, 12, 320, 18, 0.35, { urgent: true, label: '5s', timeSec: 1.25 });
      mgKit.drawDiegeticComboMeter(ctx, 720, 24, 5, { squash: sq });
    }
  });

  // 4) 5 Minigame Audio SFX Hooks (rising combo pitch, chime, buzz, throttled heartbeat, whoosh)
  const testAudio = new SoundEngine();
  testAudio.mgCombo(1);
  const p1 = testAudio._lastSfxPitch;
  testAudio.mgCombo(5);
  const p5 = testAudio._lastSfxPitch;
  assert.ok(p5 > p1, `mgCombo pitch must rise with combo streak (p1=${p1}, p5=${p5})`);
  testAudio.mgSuccess(2);
  testAudio.mgBuzz();
  testAudio.mgWhoosh(1);
  assert.equal(testAudio.mgHeartbeat(0.8), true, 'First critical mgHeartbeat pulse must fire');
  assert.equal(testAudio.mgHeartbeat(0.8), false, 'Immediate duplicate mgHeartbeat must be throttled');

  // 5) Single source of truth for timer/penalty copy & diegetic HTML HUD helpers
  const bpomSrc = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/minigames/endless_bpom_inspect.js'), 'utf8');
  const d6Src = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/minigames/day6_audit.js'), 'utf8');
  assert.equal(/-2\.5/.test(bpomSrc), false, 'endless_bpom_inspect.js must never mismatch with hardcoded -2.5s');
  assert.equal(d6Src.includes("'5/5 PEMALSUAN"), false, 'day6_audit.js must render targetSpots dynamically');
  for (const id of regKeys) {
    const rule = mgShared.getMinigameRuleSummary(id);
    assert.ok(rule && rule.durationSec > 0, `getMinigameRuleSummary(${id}) must read valid durationSec from MINIGAME_BALANCE`);
  }
  const timerHtml = mgShared.renderMinigameTimerBar('t-smoke', 'gold');
  assert.ok(timerHtml.includes('mg-diegetic-bar') && timerHtml.includes('mg-timer-bar-notches'), 'Timer bar must render diegetic notched pixel frame');
  const comboHtml = mgShared.renderMinigameComboMeter('c-smoke');
  assert.ok(comboHtml.includes('mg-combo-meter'), 'Combo meter helper must render diegetic pixel badge');
});

// ============================================================
// SUITE 27: Day 1 Banner & Day 2 Jukir Hi-Bit Pixel Art, Game Feel & Auto-Art
// ============================================================
suite('Day 1 Banner & Day 2 Jukir Hi-Bit Pixel Art, Game Feel & Auto-Art', () => {
  // 1) Auto-loading optional minigame assets via manifest.json -> registerManifestArt
  const regStats = atlas.registerManifestArt({
    minigames: {
      day1_banner: { bg: './assets/art/minigames/day1_banner/bg.webp' },
      day2_jukir: { fg: './assets/art/minigames/day2_jukir/fg.webp' }
    }
  });
  assert.equal(regStats.minigames, 2, 'registerManifestArt must register minigame art slots');
  assert.ok(atlas.LOADED_ART.mg_day1_banner_bg, 'mg_day1_banner_bg must be registered in LOADED_ART');
  atlas.LOADED_ART.mg_day1_banner_bg.complete = true;
  atlas.LOADED_ART.mg_day1_banner_bg.naturalWidth = 820;
  assert.equal(atlas.getMinigameArtImage('day1_banner', 'bg'), atlas.LOADED_ART.mg_day1_banner_bg, 'getMinigameArtImage must return loaded art image');
  delete atlas.LOADED_ART.mg_day1_banner_bg;
  delete atlas.LOADED_ART.mg_day2_jukir_fg;
  assert.equal(atlas.getMinigameArtImage('day1_banner', 'bg'), null, 'Missing optional minigame art must return null cleanly (zero 404)');

  // 2) Zero raw OS emojis in source files
  const d1Src = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/minigames/day1_banner.js'), 'utf8');
  const d2Src = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/minigames/day2_jukir.js'), 'utf8');
  const rawEmojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  assert.equal(rawEmojiRe.test(d1Src), false, 'day1_banner.js must not contain raw OS emojis');
  assert.equal(rawEmojiRe.test(d2Src), false, 'day2_jukir.js must not contain raw OS emojis');
  assert.ok(d1Src.includes('getMinigameArtImage') && d2Src.includes('getMinigameArtImage'), 'Day 1 & 2 must hook automatic minigame art lookup');
  assert.ok(d2Src.includes('drawCustomFullBodySprite'), 'Day 2 Jukir must hook spriteSheetEngine custom full-body sprites');

  // 3) Interactive Win / Wrong-Hit / Timeout tests for Day 1 Banner & Day 2 Jukir
  const origSetInt = globalThis.setInterval;
  const origClrInt = globalThis.clearInterval;
  const origSetTo = globalThis.setTimeout;
  const origClrTo = globalThis.clearTimeout;
  const origCreateEl = globalThis.document.createElement;
  const origRaf = globalThis.requestAnimationFrame;
  const origCancelRaf = globalThis.cancelAnimationFrame;

  const pendingTimeouts = [];
  const pendingRafs = [];
  let nextId = 1;
  let simClockMs = 1000;
  globalThis.setInterval = () => nextId++;
  globalThis.clearInterval = () => {};
  globalThis.setTimeout = (fn) => {
    const id = nextId++;
    pendingTimeouts.push({ id, fn, cancelled: false });
    return id;
  };
  globalThis.clearTimeout = (id) => {
    const entry = pendingTimeouts.find((t) => t.id === id);
    if (entry) entry.cancelled = true;
  };
  globalThis.requestAnimationFrame = (fn) => {
    const id = nextId++;
    pendingRafs.push({ id, fn, cancelled: false });
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    const entry = pendingRafs.find((r) => r.id === id);
    if (entry) entry.cancelled = true;
  };
  globalThis.document.createElement = (tag) => createMiniNode(tag);

  const stepRafFrames = (count = 4, stepMs = 30) => {
    for (let i = 0; i < count; i++) {
      simClockMs += stepMs;
      const batch = pendingRafs.splice(0, pendingRafs.length);
      for (const item of batch) {
        if (!item.cancelled) item.fn(simClockMs);
      }
    }
  };
  const flushTimeouts = () => {
    while (pendingTimeouts.length) {
      const item = pendingTimeouts.shift();
      if (!item.cancelled) item.fn();
    }
  };

  try {
    const s = st.createInitialState('story');

    // --- Day 1 Banner: Win path (4 rope cuts with anticipation/hitstop + board placement) ---
    let d1Won = null;
    const d1Root = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day1_banner(d1Root, s, (won) => { d1Won = won; });
    assert.ok(d1Root.querySelector('#mg1-tbar'), 'Day 1 must render diegetic timer bar');
    assert.ok(d1Root.querySelector('#mg1-combo'), 'Day 1 must render diegetic combo meter');
    const d1Canvas = d1Root.querySelector('#mg1-canvas');
    assert.ok(d1Canvas && typeof d1Canvas._day1CutKnot === 'function', 'Day 1 must expose hi-bit pixel canvas & cut hook');
    stepRafFrames(2, 20);
    for (let k = 0; k < 4; k++) {
      d1Canvas._day1CutKnot(k);
      stepRafFrames(5, 30); // advances 150ms -> clears 40ms anticipation + 55-75ms hitstop + impact frame
    }
    assert.equal(d1Root.querySelector('#mg1-step').textContent, 'SERET PAPAN KE ZONA HIJAU!', 'Step badge must advance to SERET PAPAN KE ZONA HIJAU! after all 4 knots cut');
    d1Canvas._day1PlaceBoard();
    stepRafFrames(3, 30);
    assert.ok(d1Root.querySelector('.mg-outcome-overlay'), 'Day 1 win must display outcome overlay');
    flushTimeouts();
    assert.equal(d1Won, true, 'Day 1 must finish(true) when all 4 ropes cut & board placed');

    // --- Day 1 Banner: Timeout loss path ---
    let d1Lose = null;
    const d1LoseRoot = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day1_banner(d1LoseRoot, s, (won) => { d1Lose = won; });
    const d1LoseCanvas = d1LoseRoot.querySelector('#mg1-canvas');
    d1LoseCanvas._day1Expire();
    assert.ok(d1LoseRoot.querySelector('.mg-outcome-overlay'), 'Day 1 timeout must display outcome overlay');
    flushTimeouts();
    assert.equal(d1Lose, false, 'Day 1 must finish(false) when timer expires');

    // --- Day 2 Jukir: Wrong citizen hit penalty + Win path ---
    let d2Won = null;
    const d2Root = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day2_jukir(d2Root, s, (won) => { d2Won = won; });
    assert.ok(d2Root.querySelector('#mg2-tbar'), 'Day 2 must render diegetic timer bar');
    assert.ok(d2Root.querySelector('#mg2-combo'), 'Day 2 must render diegetic combo meter');
    const d2Canvas = d2Root.querySelector('#mg2-canvas');
    assert.ok(d2Canvas && Array.isArray(d2Canvas._day2Spots) && d2Canvas._day2Spots.length === 9, 'Day 2 must have 9 vehicle hiding spots');
    stepRafFrames(2, 20);

    const targetHits = cfg.MINIGAME_BALANCE.day2_jukir.targetHits;

    // 1) Whack 1 jukir -> score = 1
    d2Canvas._day2Spots[0].entity = { kind: 'jukir', citizenId: null, state: 'up', pop: 1, timer: 2, hitAnim: 0 };
    d2Canvas._day2WhackSpot(0);
    stepRafFrames(5, 30);
    assert.equal(d2Root.querySelector('#mg2-score').textContent, `TEPOKAN: 1 / ${targetHits}`, 'Whacking jukir must increment score to 1');

    // 2) Whack citizen -> score penalised back to 0 & stage shakes hard
    d2Canvas._day2Spots[1].entity = { kind: 'citizen', citizenId: 'engkong', state: 'up', pop: 1, timer: 2, hitAnim: 0 };
    d2Canvas._day2WhackSpot(1);
    stepRafFrames(5, 30);
    assert.equal(d2Root.querySelector('#mg2-score').textContent, `TEPOKAN: 0 / ${targetHits}`, 'Whacking innocent citizen must deduct citizenScorePenalty');
    assert.ok(d2Root.querySelector('#mg2-stage').classList.contains('mg-shake-hard'), 'Wrong hit must trigger hard stage shake');

    // 3) Whack targetHits (8) jukirs -> win
    for (let h = 0; h < targetHits; h++) {
      const idx = h % 9;
      d2Canvas._day2Spots[idx].entity = { kind: 'jukir', citizenId: null, state: 'up', pop: 1, timer: 2, hitAnim: 0 };
      d2Canvas._day2WhackSpot(idx);
      stepRafFrames(5, 30);
    }
    assert.ok(d2Root.querySelector('.mg-outcome-overlay'), 'Day 2 win must display outcome overlay');
    flushTimeouts();
    assert.equal(d2Won, true, 'Day 2 must finish(true) upon reaching targetHits');

    // --- Day 2 Jukir: Timeout loss path ---
    let d2Lose = null;
    const d2LoseRoot = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day2_jukir(d2LoseRoot, s, (won) => { d2Lose = won; });
    const d2LoseCanvas = d2LoseRoot.querySelector('#mg2-canvas');
    d2LoseCanvas._day2Expire();
    assert.ok(d2LoseRoot.querySelector('.mg-outcome-overlay'), 'Day 2 timeout must display outcome overlay');
    flushTimeouts();
    assert.equal(d2Lose, false, 'Day 2 must finish(false) when timer expires');
  } finally {
    globalThis.setInterval = origSetInt;
    globalThis.clearInterval = origClrInt;
    globalThis.setTimeout = origSetTo;
    globalThis.clearTimeout = origClrTo;
    globalThis.document.createElement = origCreateEl;
    globalThis.requestAnimationFrame = origRaf;
    globalThis.cancelAnimationFrame = origCancelRaf;
  }
});

// ============================================================
// SUITE 28: Day 3 Ormas & Day 4 Traffic Hi-Bit Pixel Art, Anti-Spoiler & Auto-Art
// ============================================================
suite('Day 3 Ormas & Day 4 Traffic Hi-Bit Pixel Art, Anti-Spoiler & Auto-Art', () => {
  // 1) Static checks: zero raw OS emojis, zero spoilers, manifest auto-art & spriteSheetEngine wired
  const d3Src = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/minigames/day3_ormas.js'), 'utf8');
  const d4Src = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/minigames/day4_traffic.js'), 'utf8');
  const rawEmojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  assert.equal(rawEmojiRe.test(d3Src), false, 'day3_ormas.js must contain zero raw OS emojis');
  assert.equal(rawEmojiRe.test(d4Src), false, 'day4_traffic.js must contain zero raw OS emojis');
  assert.equal(/Cocok untuk mematahkan/i.test(d3Src), false, 'day3_ormas.js must not leak matching hints');
  assert.equal(d3Src.includes('drawAnimePortraitAura'), false, 'day3_ormas.js must remove JoJo idle aura per ART_STYLE.md');
  assert.ok(d3Src.includes('getMinigameArtImage') && d3Src.includes('drawCustomFullBodySprite'), 'day3_ormas.js must wire manifest auto-art & full-body sprites');
  assert.ok(d4Src.includes("getMinigameArtImage('day4_traffic'") && d4Src.includes('drawCustomFullBodySprite'), 'day4_traffic.js must wire manifest auto-art & full-body sprites');

  // 2) Runtime interactive tests: Day 3 wrong-hit/win/timeout & Day 4 jam-anticipation/timeout
  const origSetInt = globalThis.setInterval;
  const origClrInt = globalThis.clearInterval;
  const origSetTo = globalThis.setTimeout;
  const origClrTo = globalThis.clearTimeout;
  const origCreateEl = globalThis.document.createElement;
  const origRaf = globalThis.requestAnimationFrame;
  const origCancelRaf = globalThis.cancelAnimationFrame;

  const pendingTimeouts = [];
  const pendingRafs = [];
  let nextId = 1;
  let simClockMs = 2000;
  globalThis.setInterval = () => nextId++;
  globalThis.clearInterval = () => {};
  globalThis.setTimeout = (fn) => {
    const id = nextId++;
    pendingTimeouts.push({ id, fn, cancelled: false });
    return id;
  };
  globalThis.clearTimeout = (id) => {
    const entry = pendingTimeouts.find((t) => t.id === id);
    if (entry) entry.cancelled = true;
  };
  globalThis.requestAnimationFrame = (fn) => {
    const id = nextId++;
    pendingRafs.push({ id, fn, cancelled: false });
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    const entry = pendingRafs.find((r) => r.id === id);
    if (entry) entry.cancelled = true;
  };
  globalThis.document.createElement = (tag) => createMiniNode(tag);

  const stepRafFrames = (count = 5, stepMs = 35) => {
    for (let i = 0; i < count; i++) {
      simClockMs += stepMs;
      const batch = pendingRafs.splice(0, pendingRafs.length);
      for (const item of batch) {
        if (!item.cancelled) item.fn(simClockMs);
      }
    }
  };
  const flushTimeouts = () => {
    while (pendingTimeouts.length) {
      const item = pendingTimeouts.shift();
      if (!item.cancelled) item.fn();
    }
  };

  try {
    const s = st.createInitialState('story');

    // --- Day 3 Ormas: Diegetic Dossier, Wrong-Match Penalty & 4/4 Win Path ---
    let d3Won = null;
    const d3Root = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day3_ormas(d3Root, s, (won) => { d3Won = won; });
    assert.ok(d3Root.querySelector('#mg3-tbar'), 'Day 3 must render diegetic timer bar');
    assert.ok(d3Root.querySelector('#mg3-combo'), 'Day 3 must render diegetic combo meter');
    assert.ok(d3Root.querySelector('#mg3-legal-dossier'), 'Day 3 must render diegetic read-only legal dossier');
    assert.equal(rawEmojiRe.test(d3Root.innerHTML), false, 'Day 3 rendered DOM must contain zero raw OS emojis');
    const d3Canvas = d3Root.querySelector('#mg3-battle-canvas');
    assert.ok(d3Canvas && typeof d3Canvas._day3SubmitArg === 'function');
    stepRafFrames(2, 20);

    // Wrong match penalty
    const tBefore = parseInt(d3Root.querySelector('#mg3-timer').textContent, 10);
    const wrongOk = d3Canvas._day3SubmitArg('rokok'); // initial selectedId is 'keamanan'
    assert.equal(wrongOk, false, 'Wrong evidence match must return false');
    assert.equal(
      parseInt(d3Root.querySelector('#mg3-timer').textContent, 10),
      tBefore - cfg.MINIGAME_BALANCE.day3_ormas.wrongMatchTimePenaltySec,
      'Wrong Day 3 match must deduct exact wrongMatchTimePenaltySec'
    );
    assert.ok(d3Root.querySelector('#mg3-stage').classList.contains('mg-shake-hard'), 'Wrong Day 3 match must trigger hard stage shake');

    // Clear all 4 claims cleanly -> anticipation + gavel projectile + hitstop + K.O. -> win
    for (const id of ['keamanan', 'jalan', 'bersih', 'rokok']) {
      d3Canvas._day3Select(id);
      assert.equal(d3Canvas._day3SubmitArg(id), true, `Matching ${id} must succeed`);
      stepRafFrames(12, 35); // clears 45ms anticipation + gavel flight + hitstop + impact frame
    }
    assert.ok(d3Root.querySelector('.mg-outcome-overlay'), 'Day 3 win must display outcome overlay');
    flushTimeouts();
    assert.equal(d3Won, true, 'Day 3 must finish(true) when all 4 claims are defeated');

    // --- Day 3 Ormas: Timeout loss path ---
    let d3Lose = null;
    const d3LoseRoot = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day3_ormas(d3LoseRoot, s, (won) => { d3Lose = won; });
    const d3LoseCanvas = d3LoseRoot.querySelector('#mg3-battle-canvas');
    d3LoseCanvas._day3Expire();
    assert.ok(d3LoseRoot.querySelector('.mg-outcome-overlay'), 'Day 3 timeout must display outcome overlay');
    flushTimeouts();
    assert.equal(d3Lose, false, 'Day 3 must finish(false) when timer expires');

    // --- Day 4 Traffic: Jam anticipation break + Timeout loss path ---
    let d4Lose = null;
    const d4Root = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day4_traffic(d4Root, s, (won) => { d4Lose = won; });
    const d4Canvas = d4Root.querySelector('#mg4-canvas');
    stepRafFrames(2, 20);
    // Clear jammed tile at [1, 3] via anticipation
    assert.equal(d4Canvas._day4GridData[1][3].jammed, true, 'Tile [1,3] starts jammed');
    d4Canvas._day4ActOnTile(1, 3);
    stepRafFrames(4, 30); // advances 120ms -> clears 45ms anticipation + 60ms hitstop
    assert.equal(d4Canvas._day4GridData[1][3].jammed, false, 'Jammed tile [1,3] must shatter after anticipation resolves');
    // Expire timer -> lose
    d4Canvas._day4Expire();
    assert.ok(d4Root.querySelector('.mg-outcome-overlay'), 'Day 4 timeout must display outcome overlay');
    flushTimeouts();
    assert.equal(d4Lose, false, 'Day 4 must finish(false) when timer expires');
  } finally {
    globalThis.setInterval = origSetInt;
    globalThis.clearInterval = origClrInt;
    globalThis.setTimeout = origSetTo;
    globalThis.clearTimeout = origClrTo;
    globalThis.document.createElement = origCreateEl;
    globalThis.requestAnimationFrame = origRaf;
    globalThis.cancelAnimationFrame = origCancelRaf;
  }
});

// ============================================================
// SUITE 29: Day 5 Rats & Day 6 Audit Hi-Bit Pixel Art, Game Feel & Auto-Art
// ============================================================
suite('Day 5 Rats & Day 6 Audit Hi-Bit Pixel Art, Game Feel & Auto-Art', () => {
  // 1) Static checks: zero raw OS emojis, manifest auto-art & spriteSheetEngine wired
  const d5Src = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/minigames/day5_rats.js'), 'utf8');
  const d6Src = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/minigames/day6_audit.js'), 'utf8');
  const rawEmojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  assert.equal(rawEmojiRe.test(d5Src), false, 'day5_rats.js must contain zero raw OS emojis');
  assert.equal(rawEmojiRe.test(d6Src), false, 'day6_audit.js must contain zero raw OS emojis');
  assert.ok(d5Src.includes("getMinigameArtImage('day5_rats'") && d5Src.includes('drawCustomFullBodySprite'), 'day5_rats.js must wire manifest auto-art & full-body sprites');
  assert.ok(d6Src.includes("getMinigameArtImage('day6_audit'"), 'day6_audit.js must wire manifest auto-art slots');

  // 2) Runtime tests: Day 5 swat/win/defeat & Day 6 timeout loss
  const origSetInt = globalThis.setInterval;
  const origClrInt = globalThis.clearInterval;
  const origSetTo = globalThis.setTimeout;
  const origClrTo = globalThis.clearTimeout;
  const origCreateEl = globalThis.document.createElement;
  const origRaf = globalThis.requestAnimationFrame;
  const origCancelRaf = globalThis.cancelAnimationFrame;

  const pendingTimeouts = [];
  const pendingRafs = [];
  let nextId = 1;
  let simClockMs = 3000;
  globalThis.setInterval = () => nextId++;
  globalThis.clearInterval = () => {};
  globalThis.setTimeout = (fn) => {
    const id = nextId++;
    pendingTimeouts.push({ id, fn, cancelled: false });
    return id;
  };
  globalThis.clearTimeout = (id) => {
    const entry = pendingTimeouts.find((t) => t.id === id);
    if (entry) entry.cancelled = true;
  };
  globalThis.requestAnimationFrame = (fn) => {
    const id = nextId++;
    pendingRafs.push({ id, fn, cancelled: false });
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    const entry = pendingRafs.find((r) => r.id === id);
    if (entry) entry.cancelled = true;
  };
  globalThis.document.createElement = (tag) => createMiniNode(tag);

  const stepRafFrames = (count = 5, stepMs = 30) => {
    for (let i = 0; i < count; i++) {
      simClockMs += stepMs;
      const batch = pendingRafs.splice(0, pendingRafs.length);
      for (const item of batch) {
        if (!item.cancelled) item.fn(simClockMs);
      }
    }
  };
  const flushTimeouts = () => {
    while (pendingTimeouts.length) {
      const item = pendingTimeouts.shift();
      if (!item.cancelled) item.fn();
    }
  };

  try {
    const s = st.createInitialState('story');

    // --- Day 5 Rats: Swat Multi-Hit (anticipation + hitstop + impact frame) & Survival Win ---
    let d5Won = null;
    const d5Root = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day5_rats(d5Root, s, (won) => { d5Won = won; });
    assert.ok(d5Root.querySelector('#mg5-tbar'), 'Day 5 must render diegetic timer bar');
    assert.ok(d5Root.querySelector('#mg5-combo'), 'Day 5 must render diegetic combo meter');
    assert.equal(rawEmojiRe.test(d5Root.innerHTML), false, 'Day 5 DOM must contain zero raw OS emojis');
    const d5Canvas = d5Root.querySelector('#mg5-canvas');
    assert.ok(d5Canvas && Array.isArray(d5Canvas._day5Rats));
    stepRafFrames(2, 20);

    // Spawn 2 rats right near (200, 180) and swat both in one sweep!
    d5Canvas._day5Rats.push({ x: 196, y: 178, speed: 40, phase: 0, variant: 0 });
    d5Canvas._day5Rats.push({ x: 208, y: 184, speed: 40, phase: 1, variant: 1 });
    d5Canvas._day5SwatAt(200, 180);
    stepRafFrames(5, 30); // clears 35ms anticipation + 72ms multi-hit hitstop
    assert.equal(d5Canvas._day5GetSwatted(), 2, 'Double broom sweep must swat both clustered rats');

    // Survive until timer finishes -> win
    d5Canvas._day5SurviveWin();
    stepRafFrames(2, 30);
    assert.ok(d5Root.querySelector('.mg-outcome-overlay'), 'Day 5 win must display outcome overlay');
    flushTimeouts();
    assert.equal(d5Won, true, 'Day 5 must finish(true) when surviving until timer ends');

    // --- Day 5 Rats: Pallet HP hits 0% -> Defeat ---
    let d5Lose = null;
    const d5LoseRoot = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day5_rats(d5LoseRoot, s, (won) => { d5Lose = won; });
    const d5LoseCanvas = d5LoseRoot.querySelector('#mg5-canvas');
    d5LoseCanvas._day5DamagePallet(100);
    assert.equal(d5LoseCanvas._day5GetHp(), 0, 'Pallet HP must drop to 0%');
    assert.ok(d5LoseRoot.querySelector('#mg5-stage').classList.contains('mg-shake-hard'), 'Pallet breach must trigger hard stage shake');
    assert.ok(d5LoseRoot.querySelector('.mg-outcome-overlay'), 'Day 5 defeat must display outcome overlay');
    flushTimeouts();
    assert.equal(d5Lose, false, 'Day 5 must finish(false) when pantry HP reaches 0%');

    // --- Day 6 Audit: Timeout loss path ---
    let d6Lose = null;
    const d6LoseRoot = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day6_audit(d6LoseRoot, s, (won) => { d6Lose = won; });
    const d6LoseCanvas = d6LoseRoot.querySelector('#mg6-canvas');
    stepRafFrames(2, 20);
    d6LoseCanvas._day6Expire();
    assert.ok(d6LoseRoot.querySelector('.mg-outcome-overlay'), 'Day 6 timeout must display outcome overlay');
    flushTimeouts();
    assert.equal(d6Lose, false, 'Day 6 must finish(false) when timer expires');
  } finally {
    globalThis.setInterval = origSetInt;
    globalThis.clearInterval = origClrInt;
    globalThis.setTimeout = origSetTo;
    globalThis.clearTimeout = origClrTo;
    globalThis.document.createElement = origCreateEl;
    globalThis.requestAnimationFrame = origRaf;
    globalThis.cancelAnimationFrame = origCancelRaf;
  }
});

// ============================================================
// SUITE 30: Day 7 Bank Duel Hi-Bit Courtroom Stage, Anti-Spoiler & Auto-Art
// ============================================================
suite('Day 7 Bank Duel Hi-Bit Courtroom Stage, Anti-Spoiler & Auto-Art', () => {
  // 1) Static checks: zero raw OS emojis, zero answer leaks, manifest auto-art & spriteSheetEngine wired
  const d7Src = fs.readFileSync(path.join(ROOT_DIR, 'js/ui/minigames/day7_duel.js'), 'utf8');
  const rawEmojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  assert.equal(rawEmojiRe.test(d7Src), false, 'day7_duel.js must contain zero raw OS emojis');
  assert.ok(d7Src.includes("getMinigameArtImage('day7_duel'") && d7Src.includes('drawCustomFullBodySprite'), 'day7_duel.js must wire manifest auto-art & full-body sprites');

  // 2) Runtime tests: Win 3/3 (single outer mount), Lose 0/3 wrong answers & Lose via per-question timeout
  const origSetInt = globalThis.setInterval;
  const origClrInt = globalThis.clearInterval;
  const origSetTo = globalThis.setTimeout;
  const origClrTo = globalThis.clearTimeout;
  const origCreateEl = globalThis.document.createElement;
  const origRaf = globalThis.requestAnimationFrame;
  const origCancelRaf = globalThis.cancelAnimationFrame;

  const pendingTimeouts = [];
  const pendingRafs = [];
  let nextId = 1;
  let simClockMs = 4000;
  globalThis.setInterval = () => nextId++;
  globalThis.clearInterval = () => {};
  globalThis.setTimeout = (fn) => {
    const id = nextId++;
    pendingTimeouts.push({ id, fn, cancelled: false });
    return id;
  };
  globalThis.clearTimeout = (id) => {
    const entry = pendingTimeouts.find((t) => t.id === id);
    if (entry) entry.cancelled = true;
  };
  globalThis.requestAnimationFrame = (fn) => {
    const id = nextId++;
    pendingRafs.push({ id, fn, cancelled: false });
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    const entry = pendingRafs.find((r) => r.id === id);
    if (entry) entry.cancelled = true;
  };
  globalThis.document.createElement = (tag) => createMiniNode(tag);

  const stepRafFrames = (count = 8, stepMs = 35) => {
    for (let i = 0; i < count; i++) {
      simClockMs += stepMs;
      const batch = pendingRafs.splice(0, pendingRafs.length);
      for (const item of batch) {
        if (!item.cancelled) item.fn(simClockMs);
      }
    }
  };
  const flushTimeouts = () => {
    while (pendingTimeouts.length) {
      const item = pendingTimeouts.shift();
      if (!item.cancelled) item.fn();
    }
  };

  try {
    const makeBankState = () => {
      const s = st.createInitialState('story');
      s.kas = 5500000;
      s.history = [{ day: 1, revenue: 10000000, cogs: 3200000, tips: 0, vipBonus: 0, opex: 100000, payroll: 95000 }];
      return s;
    };

    // --- Path A: Win 3/3 cleanly with single outer shell mount ---
    let d7Won = null;
    const d7Root = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day7_duel(d7Root, makeBankState(), (won) => { d7Won = won; });
    assert.equal(d7Root._innerHTMLWrites, 1, 'Day 7 outer shell & canvas must mount once');
    assert.ok(d7Root.querySelector('#mg7-tbar'), 'Day 7 must render diegetic timer bar');
    assert.ok(d7Root.querySelector('#mg7-combo'), 'Day 7 must render diegetic combo meter');
    assert.ok(d7Root.querySelector('#mg7-fin-snapshot'), 'Day 7 must render diegetic financial snapshot');
    assert.equal(rawEmojiRe.test(d7Root.innerHTML), false, 'Day 7 DOM must contain zero raw OS emojis');
    const d7Canvas = d7Root.querySelector('#mg7-stage-canvas');
    assert.ok(d7Canvas && typeof d7Canvas._day7Answer === 'function');
    assert.equal(d7Root.querySelectorAll('.mg7-key-item').length, 2, 'Day 7 must display only 2 focused key metrics per round by default');
    assert.ok(d7Root.querySelector('#mg7-full-data'), 'Day 7 must include collapsible Data Lengkap details');
    assert.ok(d7Root.querySelector('#mg7-hint-box').classList.contains('hidden'), 'Formula hint box must be hidden initially');

    // Verify 2-tier hint opens without leaking final answer & without timer penalty
    const timeBeforeHint = d7Canvas._day7GetState().timeLeft;
    assert.equal(d7Canvas._day7ToggleHint(), true, 'Toggling formula hint must open #mg7-hint-box');
    assert.equal(d7Root.querySelector('#mg7-hint-box').classList.contains('hidden'), false);
    assert.equal(/32%|68%|110%/.test(d7Root.querySelector('#mg7-hint-box').innerHTML), false, 'Formula hint must never reveal final percentage answer');
    assert.equal(d7Canvas._day7GetState().timeLeft, timeBeforeHint, 'Opening formula hint must not deduct timer');

    // Verify optional Jeda Baca pauses timer cleanly
    assert.equal(d7Canvas._day7ToggleReadPause(), true, 'Jeda Baca must activate read pause');
    assert.equal(d7Canvas._day7GetState().readPauseLeft, cfg.MINIGAME_BALANCE.day7_duel.readPauseSec);
    stepRafFrames(2, 20);

    const qs = d7Canvas._day7GetQuestions();
    for (let q = 0; q < qs.length; q++) {
      const validIdx = qs[q].cards.findIndex((c) => c.valid);
      assert.equal(d7Canvas._day7Answer(validIdx), true, `Question ${q + 1} valid answer must succeed`);
      const fb = d7Root.querySelector('#mg7-feedback-box');
      assert.ok(fb && !fb.classList.contains('hidden') && fb.innerHTML.includes('Hitungan:'), `Question ${q + 1} must show short post-answer calculation explanation`);
      stepRafFrames(12, 35); // clears anticipation + gavel projectile + hitstop + impact frame
      flushTimeouts(); // advances to next question (or completes on Q3)
    }
    assert.equal(d7Root._innerHTMLWrites, 1, 'Advancing questions must NEVER wipe outer root.innerHTML');
    assert.ok(d7Root.querySelector('.mg-outcome-overlay'), 'Day 7 win must display outcome overlay');
    assert.equal(d7Won, true, 'Day 7 must finish(true) on 3/3 correct answers');

    // --- Path B: Lose 0/3 via wrong answers ---
    let d7WrongLose = null;
    const d7WrongRoot = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day7_duel(d7WrongRoot, makeBankState(), (won) => { d7WrongLose = won; });
    const d7WrongCanvas = d7WrongRoot.querySelector('#mg7-stage-canvas');
    const qsWrong = d7WrongCanvas._day7GetQuestions();
    for (let q = 0; q < qsWrong.length; q++) {
      const badIdx = qsWrong[q].cards.findIndex((c) => !c.valid);
      assert.equal(d7WrongCanvas._day7Answer(badIdx), false);
      assert.ok(d7WrongRoot.querySelector('#mg7-stage').classList.contains('mg-shake-hard'), 'Wrong answer must trigger hard stage shake');
      flushTimeouts();
    }
    assert.ok(d7WrongRoot.querySelector('.mg-outcome-overlay'), 'Day 7 wrong-answer defeat must display outcome overlay');
    assert.equal(d7WrongLose, false, 'Day 7 must finish(false) on 0/3 wrong answers');

    // --- Path C: Lose via per-question timer expiration ---
    let d7TimeoutLose = null;
    const d7TimeoutRoot = createMiniNode('div');
    mg.MINIGAME_REGISTRY.day7_duel(d7TimeoutRoot, makeBankState(), (won) => { d7TimeoutLose = won; });
    const d7TimeoutCanvas = d7TimeoutRoot.querySelector('#mg7-stage-canvas');
    for (let q = 0; q < 3; q++) {
      d7TimeoutCanvas._day7ExpireQuestion();
      flushTimeouts();
    }
    assert.ok(d7TimeoutRoot.querySelector('.mg-outcome-overlay'), 'Day 7 timeout defeat must display outcome overlay');
    assert.equal(d7TimeoutLose, false, 'Day 7 must finish(false) when all questions time out');
  } finally {
    globalThis.setInterval = origSetInt;
    globalThis.clearInterval = origClrInt;
    globalThis.setTimeout = origSetTo;
    globalThis.clearTimeout = origClrTo;
    globalThis.document.createElement = origCreateEl;
    globalThis.requestAnimationFrame = origRaf;
    globalThis.cancelAnimationFrame = origCancelRaf;
  }
});

// ============================================================
// SUITE 31: Anime Post-Minigame Cutscene Director (ALL 12/12 Minigames Win/Lose)
// ============================================================
suite('Anime Post-Minigame Cutscene Director (ALL 12/12 Minigames Win/Lose)', () => {
  // 1) Full 12/12 Storyboard registry validation (24 Win & Lose anime cutscenes!)
  const all12Ids = Object.keys(mg.MINIGAME_REGISTRY);
  assert.equal(all12Ids.length, 12);
  for (const id of all12Ids) {
    const winScript = mgScripts.getMinigameCutsceneScript(id, true);
    const loseScript = mgScripts.getMinigameCutsceneScript(id, false);
    assert.ok(winScript && winScript.pattern === 'victory_hype', `${id}.win must use victory_hype pattern`);
    assert.ok(loseScript && loseScript.pattern === 'defeat_despair', `${id}.lose must use defeat_despair pattern`);
    assert.ok(winScript.openingImpact.durationMs >= 100 && winScript.openingImpact.durationMs <= 160, `${id}.win impact must be 100-160ms`);
    assert.ok(winScript.cutIn && winScript.beats.length >= 2, `${id}.win must have diagonal cut-in & >=2 beats`);
    assert.ok(loseScript.openingImpact.slowMoSec >= 0.4 && loseScript.beats.length >= 2, `${id}.lose must have slow-mo onset & >=2 beats`);
    for (const b of [...winScript.beats, ...loseScript.beats]) {
      assert.ok(b.beatPauseMs >= 300 && b.beatPauseMs <= 700, `Beat pause (${b.beatPauseMs}ms) must be within 300-700ms`);
    }
  }

  // 2) Extended emotions, Key CG manifest registration (zero 404), FX primitives & 3 new SFX
  assert.equal(atlas.normalizeEmotion('proud'), 'happy');
  assert.equal(atlas.normalizeEmotion('despair'), 'sad');
  assert.equal(atlas.normalizeEmotion('sweat'), 'shock');
  assert.equal(atlas.getKeyCgImage('minigame_day1_banner_win'), null, 'Missing optional Key CG must return null cleanly');
  const cgStats = atlas.registerManifestArt({
    minigameCgs: { minigame_day1_banner_win: './assets/art/cg/minigame_day1_banner_win.webp' }
  });
  assert.equal(cgStats.keyCgs, 1);
  atlas.LOADED_KEY_CGS.minigame_day1_banner_win.img.complete = true;
  atlas.LOADED_KEY_CGS.minigame_day1_banner_win.img.naturalWidth = 960;
  assert.ok(atlas.getKeyCgImage('minigame_day1_banner_win'), 'Registered minigame Key CG must resolve');
  delete atlas.LOADED_KEY_CGS.minigame_day1_banner_win;

  const mockCtx = createCanvasCtxMock();
  cinema.drawImpactFreezeFrame(mockCtx, 820, 330, 0.3, 'SLASH!!', '#FAD4A6');
  cinema.drawSymbolicCornerCracks(mockCtx, 820, 330, 1);
  cinema.drawDefeatDesaturationWash(mockCtx, 820, 330, 0.85, 1.2);
  for (const kind of ['coffee_gold', 'receipt_notes', 'comedy_petals']) {
    cinema.drawCelebrationParticles(mockCtx, 820, 330, kind, 1.2);
  }
  sprites.drawAnimeManpu(mockCtx, 'cloud_gloom', 400, 120, 1.2, 1);
  sprites.drawAnimeManpu(mockCtx, 'head_steam', 400, 120, 1.2, 1);

  const testAudio = new SoundEngine();
  testAudio.animeVictoryFanfare();
  testAudio.animeRecordScratch();
  testAudio.animeBassDrop();

  // 3) Interactive Playback State Machine: Win (impact -> cutin -> beat -> deferred summary) & Lose (Day 3 Ormas choices deferred!)
  const origRaf = globalThis.requestAnimationFrame;
  const origCancelRaf = globalThis.cancelAnimationFrame;
  const origCreateEl = globalThis.document.createElement;
  const pendingRafs = [];
  let nextId = 1;
  let clockMs = 5000;
  globalThis.requestAnimationFrame = (fn) => {
    const id = nextId++;
    pendingRafs.push({ id, fn, cancelled: false });
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    const item = pendingRafs.find((r) => r.id === id);
    if (item) item.cancelled = true;
  };
  globalThis.document.createElement = (tag) => createMiniNode(tag);

  const stepRaf = (frames = 4, stepMs = 40) => {
    for (let i = 0; i < frames; i++) {
      clockMs += stepMs;
      const batch = pendingRafs.splice(0, pendingRafs.length);
      for (const item of batch) {
        if (!item.cancelled) item.fn(clockMs);
      }
    }
  };

  try {
    // A) Day 1 Win: starts in 'impact' with #mg-summary-panel hidden, transitions impact -> cutin -> beat -> reveals summary
    let continued = false;
    const winRoot = createMiniNode('div');
    const stopWin = mgCs.mountPostMinigameCutsceneStage(winRoot, 'day1_banner', true, {
      summaryText: 'Data +1!',
      onContinue: () => { continued = true; }
    });
    assert.equal(winRoot._cutsceneGetState().phase, 'impact', 'Victory cutscene must open in hit-freeze impact phase');
    assert.ok(winRoot.querySelector('#mg-summary-panel').classList.contains('hidden'), 'Summary must stay hidden until climax completes');
    stepRaf(6, 40); // > 145ms -> enters cutin
    assert.equal(winRoot._cutsceneGetState().phase, 'cutin', 'Victory cutscene must transition from impact to diagonal cut-in');
    stepRaf(24, 40); // > 0.78s -> enters beat 0
    assert.equal(winRoot._cutsceneGetState().phase, 'beat', 'Victory cutscene must enter beat 0 after cut-in');
    // Advance beat 0 -> snap text -> advance to beat 1 -> snap text -> reveal summary
    winRoot._cutsceneAdvance();
    winRoot._cutsceneAdvance();
    assert.equal(winRoot._cutsceneGetState().beatIdx, 1);
    winRoot._cutsceneAdvance();
    winRoot._cutsceneAdvance();
    assert.equal(winRoot._cutsceneGetState().summaryRevealed, true, 'Summary must reveal after final climax beat');
    assert.equal(winRoot.querySelector('#mg-summary-panel').classList.contains('hidden'), false);
    winRoot.querySelector('#mg-continue-btn').onclick();
    assert.equal(continued, true);
    stopWin();

    // B) Day 3 Ormas Lose via showMinigameResult: plays defeat cutscene FIRST, Skip reveals #ormas-pay / #ormas-refuse choices!
    let ormasDecision = null;
    const loseRoot = createMiniNode('div');
    const s3 = st.createInitialState('story');
    mgShared.showMinigameResult(loseRoot, 'day3_ormas', false, {}, s3, (res) => { ormasDecision = res; });
    assert.equal(loseRoot._cutsceneGetState().pattern, 'defeat_despair');
    assert.ok(loseRoot.querySelector('#mg-summary-panel').classList.contains('hidden'), 'Ormas defeat choice panel must stay hidden until cutscene finishes or Skip');
    loseRoot._cutsceneSkip();
    assert.equal(loseRoot.querySelector('#mg-summary-panel').classList.contains('hidden'), false, 'Skip must immediately reveal Ormas choices');
    loseRoot.querySelector('#ormas-refuse').onclick();
    assert.deepEqual(ormasDecision, { ormasChoice: 'refuse' }, 'Refuse choice button must remain 100% functional after cutscene');

    // C) Smoke playback + Skip -> deferred summary across all remaining Story & Endless Win/Lose cutscenes!
    for (const mgId of [
      'day2_jukir', 'day4_traffic', 'day5_rats', 'day6_audit', 'day7_duel',
      'endless_espresso_rush', 'endless_bpom_inspect', 'endless_fake_qris', 'endless_blackout', 'endless_flash_viral'
    ]) {
      for (const isWin of [true, false]) {
        const r = createMiniNode('div');
        const stop = mgCs.mountPostMinigameCutsceneStage(r, mgId, isWin, { summaryText: 'OK' });
        assert.ok(r.querySelector('#mg-summary-panel').classList.contains('hidden'), `${mgId}:${isWin ? 'win' : 'lose'} summary must stay hidden initially`);
        stepRaf(6, 40);
        r._cutsceneSkip();
        assert.equal(r.querySelector('#mg-summary-panel').classList.contains('hidden'), false, `${mgId}:${isWin ? 'win' : 'lose'} skip must reveal summary`);
        stop();
      }
    }

    // D) Day 5 Rats Lose via showMinigameResult: plays defeat cutscene FIRST, Skip reveals #rats-discard / #rats-serve choices!
    let ratDecision = null;
    const ratLoseRoot = createMiniNode('div');
    mgShared.showMinigameResult(ratLoseRoot, 'day5_rats', false, {}, s3, (res) => { ratDecision = res; });
    assert.equal(ratLoseRoot._cutsceneGetState().pattern, 'defeat_despair');
    assert.ok(ratLoseRoot.querySelector('#mg-summary-panel').classList.contains('hidden'), 'Day 5 Rats lose choice panel must stay hidden until cutscene ends or Skip');
    ratLoseRoot._cutsceneSkip();
    assert.equal(ratLoseRoot.querySelector('#mg-summary-panel').classList.contains('hidden'), false, 'Skip must reveal Day 5 Rats choices');
    ratLoseRoot.querySelector('#rats-discard').onclick();
    assert.deepEqual(ratDecision, { ratChoice: 'discard' }, 'Discard choice button must remain 100% functional after cutscene');
  } finally {
    globalThis.requestAnimationFrame = origRaf;
    globalThis.cancelAnimationFrame = origCancelRaf;
    globalThis.document.createElement = origCreateEl;
  }
});

// ============================================================
// RUNNER
// ============================================================
let passed = 0;
let failed = 0;

console.log('=== KOHPITIAM Core Automated Test Suite ===');
for (const s of suites) {
  const t0 = Date.now();
  try {
    await s.fn();
    passed++;
    console.log(`  [PASS] ${s.name} (${Date.now() - t0}ms)`);
  } catch (err) {
    failed++;
    console.error(`  [FAIL] ${s.name}`);
    console.error(`         ${err.stack || err.message}`);
  }
}

console.log(`\nSummary: ${passed}/${suites.length} suites passed, ${failed} failed.`);
process.exit(failed > 0 ? 1 : 0);
