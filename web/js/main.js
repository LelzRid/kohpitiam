// KOHPITIAM: The Business Analyst Tycoon — Main Game Controller (Story Mode 7 Hari + Sandbox Mode Big Ambitions)

import {
  CLOSING_BALANCE,
  ENDLESS_SCORE_BALANCE,
  MINIGAME_CONSEQUENCES,
  getCashGaugeTarget
} from './config/balanceConfig.js';
import { BANK_TARGET_KAS, INGREDIENTS, WEATHER_TYPES } from './data/gameData.js';
import { evaluateEnding, unlockEnding } from './data/endings.js';
import { unlockAchievement } from './data/achievements.js';
import {
  applyEndOfDayClosing,
  calculateBreakEvenAnalysis,
  checkEndlessGameOver,
  clearSave,
  computeEndlessScore,
  createDailyLedger,
  createInitialState,
  createPhaseSnapshot,
  formatRp,
  getBondEffects,
  getDayConfig,
  getEndlessWeeklyRent,
  getTableCapacity,
  isTutorialAutoDisabled,
  isTutorialDone,
  loadGame,
  prepareStateForSave,
  recordCashTransaction,
  restorePhaseSnapshot,
  rollDailyMarket,
  saveEndlessScoreRecord,
  saveGame,
  setTutorialDone
} from './engine/state.js';
import { getTutorialSteps } from './data/tutorialScripts.js';
import { sfx } from './engine/audio.js';
import { OperationalSimulation } from './engine/simulation.js';
import { createWeatherParticles, renderKopitiamScene } from './render/kopitiamCanvas.js';
import { getIngredientIconUrl, renderPixelIconHtml } from './render/pixelArtAtlas.js';
import { launchMinigame, rollEndlessMinigame } from './ui/minigames/index.js';
import { previewMinigameResultCutscene } from './ui/minigames/shared.js';
import { renderPrepScreen } from './ui/prep/index.js';
import { renderDashboardModal, renderNightlyReport } from './ui/dashboard.js';
import {
  renderEndlessGameOverScreen,
  renderEndingScreen,
  renderGalleryModal,
  renderScoreboardModal,
  renderStoryScreen,
  renderTitleScreen,
  stopTitlePreview
} from './ui/screens.js';
import { stopActiveCutscene } from './ui/cutsceneEngine.js';
import { renderJournalModal } from './ui/journalModal.js';
import { closeActiveSpotlight, startSpotlightTutorial } from './ui/tutorialSpotlight.js';

let state = createInitialState('story');
let sim = null;
let opsRafId = 0;
let opsLastTs = 0;
const weatherFx = createWeatherParticles();

const screens = {
  title: document.getElementById('screen-title'),
  story: document.getElementById('screen-story'),
  prep: document.getElementById('screen-prep'),
  ops: document.getElementById('screen-ops'),
  report: document.getElementById('screen-report'),
  ending: document.getElementById('screen-ending')
};

const hudBar = document.getElementById('hud-bar');
const modalDashboard = document.getElementById('modal-dashboard');
const modalJournal = document.getElementById('modal-journal');
const modalGallery = document.getElementById('modal-gallery');
const modalScoreboard = document.getElementById('modal-scoreboard');

function showScreen(name) {
  stopTitlePreview();
  stopActiveCutscene();
  closeActiveSpotlight('screen_change');
  if (name !== 'ops' && opsRafId) {
    cancelAnimationFrame(opsRafId);
    opsRafId = 0;
  }
  Object.entries(screens).forEach(([k, el]) => {
    el.classList.toggle('active', k === name);
  });
  hudBar.classList.toggle('hidden', name === 'title');
  state.phase = name;
  updateHud();
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const div = document.createElement('div');
  div.className = `toast ${type}`;
  div.textContent = message;
  container.appendChild(div);
  setTimeout(() => div.remove(), 4000);
}

function triggerAchievement(id) {
  const ach = unlockAchievement(id);
  if (!ach) return;
  sfx.achievement();
  const container = document.getElementById('toast-container');
  const card = document.createElement('div');
  card.className = 'steam-ach-toast';
  card.innerHTML = `
    <div class="steam-ach-icon">${ach.icon}</div>
    <div class="steam-ach-body">
      <div class="steam-ach-eyebrow">🏆 PENCAPAIAN TERBUKA!</div>
      <strong>${ach.title}</strong>
      <span>${ach.desc}</span>
    </div>
  `;
  container.appendChild(card);
  setTimeout(() => card.remove(), 5200);
}

function checkStateAchievements() {
  if (!state) return;
  if (state.kas >= BANK_TARGET_KAS) triggerAchievement('millionaire');
  if ((state.placedFurniture?.length || 0) >= 5) triggerAchievement('interior_designer');
  const autoCount = Object.values(state.installedUpgrades || {}).reduce((a, b) => a + b, 0);
  if (autoCount >= 2) triggerAchievement('kitchen_pro');
  if ((state.employees?.length || 0) >= 2) triggerAchievement('hr_boss');
  if ((state.branches?.length || 0) >= 1) triggerAchievement('multi_branch');
}

function hydrateStaticPixelIcons() {
  document.querySelectorAll('[data-px-icon]').forEach((el) => {
    const id = el.getAttribute('data-px-icon');
    const sz = Number(el.getAttribute('data-px-size')) || 16;
    if (id) el.innerHTML = renderPixelIconHtml(id, id, sz);
  });
}

function setPauseButtonState(isPaused) {
  const btn = document.getElementById('btn-ops-pause');
  if (!btn) return;
  btn.dataset.paused = isPaused ? '1' : '0';
  btn.innerHTML = renderPixelIconHtml(isPaused ? 'play' : 'pause', isPaused ? 'Lanjut' : 'Jeda', 14);
}

function isOpsPauseActive() {
  return document.getElementById('btn-ops-pause')?.dataset.paused === '1';
}

hydrateStaticPixelIcons();

function updateHud() {
  const dayCfg = getDayConfig(state.day, state);
  const weather = WEATHER_TYPES[dayCfg.weather] || WEATHER_TYPES.normal;

  document.getElementById('hud-day').textContent =
    state.mode === 'sandbox'
      ? `ENDLESS • Mg ${Math.floor((state.day - 1) / 7) + 1} H${state.day}`
      : `HARI ${state.day} / 7`;

  const phaseLabels = {
    story: state.mode === 'sandbox' ? 'BRIEFING PAMAN HOK' : '05:30 SUBUH • CERITA & KEJADIAN',
    minigame: '05:30 SUBUH • MINIGAME LAPANGAN',
    prep: 'FASE 2 • INTERIOR, KARYAWAN & PASAR',
    ops: 'FASE 3 • OPERASIONAL KEDAI',
    report: 'FASE 4 • LAPORAN LABA RUGI',
    ending: 'EPILOG AKHIR'
  };
  document.getElementById('hud-phase').textContent = phaseLabels[state.phase] || '';

  const wEl = document.getElementById('hud-weather');
  const wIconId = dayCfg.weather === 'rain' ? 'rain' : dayCfg.weather === 'hot' ? 'hot' : 'sun';
  wEl.querySelector('.pill-icon').innerHTML = renderPixelIconHtml(wIconId, weather.name, 16);
  wEl.querySelector('.pill-text').textContent = `${weather.name} (${weather.temp})`;

  document.getElementById('hud-kas').textContent = formatRp(state.kas);
  const targetKas = getCashGaugeTarget(state.mode);
  const pct = Math.max(0, Math.min(100, Math.round((state.kas / targetKas) * 100)));
  document.getElementById('hud-kas-bar').style.width = `${pct}%`;

  document.getElementById('hud-percaya').textContent = state.percaya;
  document.getElementById('hud-data').textContent = state.data;

  const scoreCard = document.getElementById('hud-score-card');
  const scoreVal = document.getElementById('hud-score');
  if (scoreCard && scoreVal) {
    const isEndless = state.mode === 'sandbox';
    scoreCard.classList.toggle('hidden', !isEndless);
    if (isEndless) {
      const sc = computeEndlessScore(state).total;
      state.endlessScore = sc;
      scoreVal.textContent = sc.toLocaleString('id-ID');
    }
  }
  checkStateAchievements();
  if (state && state.phase === 'prep') {
    saveGame(state);
  }
}

// ============================================================
// GAME FLOW: STORY MODE (7 DAYS) & SANDBOX MODE (ENDLESS)
// ============================================================

function startNewGame(mode = 'story') {
  clearSave();
  state = createInitialState(mode);
  startDay(1);
}

function continueGame() {
  const saved = loadGame();
  if (!saved) {
    startNewGame('story');
    return;
  }
  state = saved;

  // Resume exact active phase without resetting day or duplicating prior rewards!
  if (state.pendingDay7Duel) {
    enterDay7BankSequence();
    return;
  }
  if (state.phase === 'prep') {
    if (!state.dailyLedger) state.dailyLedger = createDailyLedger(state);
    enterPrepPhase();
    return;
  }
  if (state.phase === 'ops') {
    if (state.preOpsSnapshot) {
      state = restorePhaseSnapshot(state, state.preOpsSnapshot, { keepPreOps: true });
    }
    if (!state.dailyLedger) state.dailyLedger = createDailyLedger(state);
    enterOpsPhase();
    return;
  }
  if (state.phase === 'report' && state.dailyLedger) {
    enterReportPhase();
    return;
  }
  if ((state.phase === 'story' || state.phase === 'minigame') && state.dayStartSnapshot) {
    state = restorePhaseSnapshot(state, state.dayStartSnapshot, { keepDayStart: true });
    runSubuhSequence();
    return;
  }

  // Fallback for legacy saves without active phase snapshot
  const nextDay =
    state.mode === 'sandbox'
      ? (state.history?.length || 0) + 1
      : Math.min(7, (state.history?.length || 0) + 1);
  startDay(nextDay);
}

function startDay(dayNum) {
  state.day = dayNum;
  state.dayModifiers = {};
  state.baTaskChoice = null;
  state.baCaseChoice = null;
  state.hrTrainCountToday = 0;
  state.hrTrainedIdsToday = [];
  state.pendingDay7Duel = false;
  state.pendingEndlessMgId = null;
  state.preOpsSnapshot = null;

  // Roll daily & weekly fluctuating raw material prices!
  rollDailyMarket(state);
  state.dailyLedger = createDailyLedger(state);

  // Pre-roll Endless crisis so quitting/reloading cannot dodge it or reroll prices
  if (state.mode === 'sandbox' && dayNum >= 2) {
    const rentDue = getEndlessWeeklyRent(dayNum);
    if (dayNum % 7 === 0) {
      showToast(`📅 Hari ke-${dayNum}: Jatuh tempo Sewa Ruko Mingguan (${formatRp(rentDue)}) saat tutup buku malam ini!`, 'warn');
    } else if (dayNum % 7 === 1) {
      showToast(`📈 Awal Minggu ke-${Math.floor((dayNum - 1) / 7) + 1}: Inflasi & harga pasar bahan mentah diperbarui!`, 'info');
    }
    const crisisMg = rollEndlessMinigame(state);
    if (crisisMg) {
      state.pendingEndlessMgId = crisisMg.id;
      showToast(`🚨 KRISIS MENDADAK ENDLESS: ${crisisMg.title}`, 'bad');
    }
  }

  // Capture clean Day-Start snapshot BEFORE Subuh cutscenes/minigames modify stats
  state.phase = state.mode === 'sandbox' && dayNum >= 2 ? (state.pendingEndlessMgId ? 'minigame' : 'prep') : 'story';
  state.dayStartSnapshot = createPhaseSnapshot(state);
  saveGame(state);

  runSubuhSequence();
}

function runSubuhSequence() {
  const dayNum = state.day;
  const dayCfg = getDayConfig(dayNum, state);

  if (state.mode === 'sandbox') {
    if (dayNum === 1) {
      showScreen('story');
      renderStoryScreen(screens.story, state, () => enterPrepPhase(), null, updateHud);
      return;
    }
    if (state.pendingEndlessMgId) {
      const mgId = state.pendingEndlessMgId;
      state.phase = 'minigame';
      state.endlessMinigamesPlayed = (state.endlessMinigamesPlayed || 0) + 1;
      updateHud();
      launchMinigame(mgId, state, (won, extra) => {
        state.pendingEndlessMgId = null;
        applySubuhMinigameConsequence(mgId, won, extra);
        enterPrepPhase();
      });
    } else {
      enterPrepPhase();
    }
    return;
  }

  // Story Mode (7 Days GDD)
  showScreen('story');
  renderStoryScreen(screens.story, state, () => {
    if (dayCfg.minigameTiming === 'subuh') {
      state.phase = 'minigame';
      updateHud();
      launchMinigame(dayCfg.minigameId, state, (won, extra) => {
        applySubuhMinigameConsequence(dayCfg.minigameId, won, extra);
        enterPrepPhase();
      });
    } else {
      enterPrepPhase();
    }
  }, null, updateHud);
}

function enterDay7BankSequence() {
  state.pendingDay7Duel = true;
  state.dayStartSnapshot = null;
  state.preOpsSnapshot = null;
  showScreen('story');
  saveGame(state);
  renderStoryScreen(
    screens.story,
    state,
    () => {
      state.phase = 'minigame';
      updateHud();
      launchMinigame('day7_duel', state, (won) => {
        state.minigameResults.day7_duel = won;
        state.pendingDay7Duel = false;
        if (won) state.data += 1;
        enterEndingPhase();
      });
    },
    'day7_pre_duel'
  );
}

function applySubuhMinigameConsequence(minigameId, won, extra = {}) {
  state.minigameResults[minigameId] = won;
  state.dailyLedger.minigameWon = won;
  if (state.mode === 'sandbox' && won) {
    state.endlessMinigamesWon = (state.endlessMinigamesWon || 0) + 1;
  }

  const mc = MINIGAME_CONSEQUENCES;
  const mgWinPts = ENDLESS_SCORE_BALANCE.weights.perMinigameWin;
  const bondFx = getBondEffects(state);
  const scaleCrisisFee = (amt) => Math.round(amt * (1 - (bondFx.crisisPenaltyReduction || 0)));
  const engkongNote = bondFx.crisisPenaltyReduction > 0 ? ' (ditekan solidaritas Engkong -25%)' : '';

  if (minigameId === 'day1_banner') {
    const c = mc.day1_banner;
    if (won) {
      state.data += c.win.data;
      state.dayModifiers.bannerWinBoost = true;
      showToast(`Menang! Visibilitas 100%, Komuter pagi +20%, Data +${c.win.data}.`, 'good');
    } else {
      state.dayModifiers.bryanBannerPenalty = true;
      showToast('Kalah! Spanduk Bryan menutupi ruko (-30% traffic pagi).', 'bad');
    }
  } else if (minigameId === 'day2_jukir') {
    const c = mc.day2_jukir;
    if (won) {
      triggerAchievement('clean_street');
      showToast('Trotoar bersih dari pungli parkir! Biaya siluman Rp0.', 'good');
    } else {
      state.dayModifiers.jukirPenalty = true;
      state.flags.ormasFailedCount += c.lose.ormasFailedDelta;
      const cutPct = Math.round(CLOSING_BALANCE.jukirRevenueCutRate * 100);
      showToast(`Kalah! Parkir liar aktif (-15% kepuasan & potong omzet ${cutPct}%).`, 'bad');
    }
  } else if (minigameId === 'day3_ormas') {
    const c = mc.day3_ormas;
    if (won) {
      state.data += c.win.data;
      state.percaya += c.win.percaya;
      triggerAchievement('clean_street');
      showToast(`Ormas mundur! Rp0 keluar, Data +${c.win.data}, Percaya +${c.win.percaya}.`, 'good');
    } else {
      state.flags.ormasFailedCount += c.loseOrmasFailedDelta;
      const ormasFee = scaleCrisisFee(c.losePay.illegalSurcharge);
      if (extra.ormasChoice === 'pay' && state.kas >= ormasFee) {
        recordCashTransaction(state, 'illegal', -ormasFee, `Kwitansi Damai Ormas${engkongNote}`);
        state.percaya += c.losePay.percaya;
        state.flags.paidUpeti = true;
        showToast(`Bayar kwitansi ormas ${formatRp(ormasFee)}${engkongNote} (masuk Biaya Siluman).`, 'bad');
      } else {
        state.dayModifiers.ormasBanner = true;
        showToast('Ormas pasang spanduk intimidasi di depan ruko (-35% pelanggan)!', 'bad');
      }
    }
  } else if (minigameId === 'day4_traffic') {
    const c = mc.day4_traffic;
    if (won) {
      showToast('Pikap logistik tiba tepat waktu! Bahan segar 100%.', 'good');
    } else {
      state.stock.esgula = Math.floor((state.stock.esgula || 0) * c.lose.stockKeepRatio);
      state.stock.susu = Math.floor((state.stock.susu || 0) * c.lose.stockKeepRatio);
      state.dayModifiers.morningMenuLocked = true;
      const lossPct = Math.round((1 - c.lose.stockKeepRatio) * 100);
      showToast(`Logistik telat! ${lossPct}% es & susu rusak, Es Kopi & Telur terkunci sesi pagi.`, 'bad');
    }
  } else if (minigameId === 'day5_rats') {
    const c = mc.day5_rats;
    if (won) {
      showToast('Gudang aman! 100% sisa stok kemarin terselamatkan.', 'good');
    } else if (extra.ratChoice === 'serve') {
      state.percaya += c.loseServe.percaya;
      state.flags.servedContaminated = true;
      state.dayModifiers.contaminatedToday = true;
      showToast(`Nekat pakai bahan terkontaminasi! Reputasi jatuh (Percaya ${c.loseServe.percaya}).`, 'bad');
    } else {
      state.stock.kopi = Math.floor((state.stock.kopi || 0) * c.loseDiscard.stockKeepRatio);
      state.stock.roti = Math.floor((state.stock.roti || 0) * c.loseDiscard.stockKeepRatio);
      state.data += c.loseDiscard.data;
      const lossPct = Math.round((1 - c.loseDiscard.stockKeepRatio) * 100);
      showToast(`${lossPct}% stok kopi & roti sisa dibuang demi higienitas (Data +${c.loseDiscard.data}).`, 'warn');
    }
  } else if (minigameId === 'day6_audit') {
    const c = mc.day6_audit;
    if (won) {
      state.data += c.win.data;
      state.percaya += c.win.percaya;
      showToast(`Mafia tanah kabur! Data +${c.win.data}, Percaya +${c.win.percaya}!`, 'good');
    } else {
      const mafiaFee = scaleCrisisFee(c.lose.illegalSurcharge);
      recordCashTransaction(state, 'illegal', -mafiaFee, `Uang Damai Sengketa Mafia Tanah${engkongNote}`);
      state.dayModifiers.halfTablesBlocked = true;
      showToast(`Gagal audit! ${formatRp(mafiaFee)}${engkongNote} keluar & 50% meja diblokir seharian!`, 'bad');
    }
  } else if (minigameId === 'endless_espresso_rush') {
    const c = mc.endless_espresso_rush;
    if (won) {
      state.dayModifiers.espressoBoost = true;
      state.data += c.win.data;
      showToast(`Ketel espresso stabil! Seduh minuman +22% lebih cepat (+${mgWinPts} Skor)!`, 'good');
    } else {
      recordCashTransaction(state, 'illegal', c.lose.cash, 'Servis Darurat Ketel Espresso');
      state.dayModifiers.espressoPenalty = true;
      showToast(`Ketel meledak! Servis darurat -${formatRp(c.lose.illegalSurcharge)} & seduhan melambat!`, 'bad');
    }
  } else if (minigameId === 'endless_bpom_inspect') {
    const c = mc.endless_bpom_inspect;
    if (won) {
      state.percaya += c.win.percaya;
      state.dayModifiers.bpomBonus = true;
      showToast(`Lolos Sidak Higienis A+! Percaya +${c.win.percaya}, Tips +15% (+${mgWinPts} Skor)!`, 'good');
    } else {
      const bpomFee = scaleCrisisFee(c.lose.illegalSurcharge);
      recordCashTransaction(state, 'illegal', -bpomFee, `Denda Sidak Dinas Kesehatan${engkongNote}`);
      state.percaya += c.lose.percaya;
      showToast(`Kena sanksi sidak! Denda -${formatRp(bpomFee)}${engkongNote} & Percaya ${c.lose.percaya}!`, 'bad');
    }
  } else if (minigameId === 'endless_fake_qris') {
    const c = mc.endless_fake_qris;
    if (won) {
      state.data += c.win.data;
      showToast(`Struk QRIS palsu terbongkar! Kas aman, Data +${c.win.data} (+${mgWinPts} Skor)!`, 'good');
    } else {
      const qrisFee = scaleCrisisFee(c.lose.illegalSurcharge);
      recordCashTransaction(state, 'illegal', -qrisFee, `Kebocoran Struk QRIS Palsu${engkongNote}`);
      showToast(`Kecolongan QRIS editan! Kas bocor -${formatRp(qrisFee)}${engkongNote}!`, 'bad');
    }
  } else if (minigameId === 'endless_blackout') {
    const c = mc.endless_blackout;
    if (won) {
      state.data += c.win.data;
      showToast(`Genset darurat stabil 100%! Semua es & susu selamat (+${mgWinPts} Skor)!`, 'good');
    } else {
      recordCashTransaction(state, 'illegal', c.lose.cash, 'Solar & Perbaikan Listrik Padam');
      state.stock.esgula = Math.floor((state.stock.esgula || 0) * c.lose.stockKeepRatio);
      state.stock.susu = Math.floor((state.stock.susu || 0) * c.lose.stockKeepRatio);
      const lossPct = Math.round((1 - c.lose.stockKeepRatio) * 100);
      showToast(`Mati lampu! ${lossPct}% es & susu rusak + biaya darurat -${formatRp(c.lose.illegalSurcharge)}!`, 'bad');
    }
  } else if (minigameId === 'endless_flash_viral') {
    const c = mc.endless_flash_viral;
    if (won) {
      state.dayModifiers.flashViralBoost = true;
      recordCashTransaction(state, 'minigame_bonus', c.win.cash, 'Bonus Pesanan Viral');
      state.percaya += c.win.percaya;
      showToast(`Pesanan viral sukses! Traffic +35%, Bonus +${formatRp(c.win.cash)} (+${mgWinPts} Skor)!`, 'good');
    } else {
      state.dayModifiers.flashViralPenalty = true;
      state.percaya += c.lose.percaya;
      showToast(`Antrean viral kacau! Percaya ${c.lose.percaya} & traffic -20% hari ini!`, 'bad');
    }
  }

  updateHud();
}

function enterPrepPhase() {
  state.dayStartSnapshot = null;
  state.preOpsSnapshot = null;
  showScreen('prep');
  saveGame(state);
  sfx.playTrack('prep');
  renderPrepScreen(screens.prep, state, {
    updateHud,
    toast: showToast,
    onOpenShop: () => enterOpsPhase(),
    onEndlessRetire: () =>
      enterEndlessGameOver({
        failed: true,
        reason: 'retired',
        headline: 'SESI ENDLESS SELESAI — CATAT SKORMU!',
        detail: `Kamu mengakhiri sesi Mode Endless di Hari ${state.day} dengan Kas ${formatRp(state.kas)} dan Reputasi Percaya ${state.percaya}. Masukkan namamu untuk menyimpan skor ke database!`
      })
  });
}

function enterOpsPhase() {
  // Capture exact pre-shift snapshot so quitting/reloading mid-shift cannot farm earnings!
  if (!state.preOpsSnapshot) {
    state.preOpsSnapshot = createPhaseSnapshot(state);
  }
  showScreen('ops');
  saveGame(prepareStateForSave(state));
  sfx.playTrack('ops');
  const canvas = document.getElementById('kopitiam-canvas');
  const ctx = canvas.getContext('2d');
  const logEl = document.getElementById('live-log');
  logEl.innerHTML = '';

  const addLog = (msg, cls = '') => {
    const div = document.createElement('div');
    div.className = `log-entry ${cls}`;
    const timeStr = sim ? sim.getFormattedClock() : '06:30';
    div.textContent = `[${timeStr}] ${msg}`;
    logEl.prepend(div);
    if (logEl.children.length > 35) logEl.lastChild.remove();
  };

  sim = new OperationalSimulation(state, {
    onLog: addLog,
    onUpdateHud: () => {
      updateHud();
      updateOpsSidebar();
    },
    onAchievementEvent: (ev, data = {}) => {
      if (ev === 'pet_mochi') triggerAchievement('pet_mochi');
      else if (ev === 'viral_vip') triggerAchievement('viral_vip');
      else if (ev === 'served') {
        if (data.served >= 1) triggerAchievement('first_brew');
        if (data.combo >= 8) triggerAchievement('combo_king');
        const bep = calculateBreakEvenAnalysis(state);
        if (data.served >= bep.bepUnits) triggerAchievement('bep_master');
      }
    },
    onFinishDay: () => {
      if (opsRafId) {
        cancelAnimationFrame(opsRafId);
        opsRafId = 0;
      }
      applyEndOfDayClosing(state);
      updateHud();
      const endlessFail = checkEndlessGameOver(state);
      if (endlessFail.failed) {
        enterEndlessGameOver(endlessFail);
        return;
      }
      if (state.mode === 'story' && state.day === 7) {
        // Dramatic Bank Office Cutscene at 13:30 before Final Duel!
        enterDay7BankSequence();
      } else {
        enterReportPhase();
      }
    }
  });

  document.querySelectorAll('.speed-btn[data-speed]').forEach((b) => {
    b.classList.toggle('active', b.dataset.speed === '1');
  });
  setPauseButtonState(false);

  lastStockSig = '';
  lastBoostSig = '';
  updateOpsSidebar();
  updateOpsBoostMeter();
  opsLastTs = 0;
  let consecutiveErrors = 0;
  const MAX_OPS_FRAME_ERRORS = 5;

  function opsLoop(ts) {
    if (state.phase !== 'ops' || !sim) return;
    if (!opsLastTs) {
      opsLastTs = ts;
    }
    const rawDt = Math.max(0.001, Math.min(0.05, (ts - opsLastTs) / 1000));
    opsLastTs = ts;

    try {
      sim.update(rawDt);
      renderKopitiamScene(ctx, state, sim, Math.max(0, sim.simTime), weatherFx);

      document.getElementById('ops-clock').textContent = sim.getFormattedClock();
      document.getElementById('ops-status-badge').textContent =
        sim.gameMinutes >= sim.closeMinutes ? 'TUTUP' : sim.paused ? 'JEDA' : 'BUKA';

      updateOpsSidebar();
      updateOpsBoostMeter();
      consecutiveErrors = 0;
    } catch (err) {
      consecutiveErrors += 1;
      console.error(`Ops loop frame error (${consecutiveErrors}/${MAX_OPS_FRAME_ERRORS}):`, err);
      if (consecutiveErrors >= MAX_OPS_FRAME_ERRORS) {
        if (opsRafId) {
          cancelAnimationFrame(opsRafId);
          opsRafId = 0;
        }
        if (sim) sim.paused = true;
        showToast('Simulasi dijeda karena terjadi error berulang. Cek Console (F12) atau kembali ke Menu.', 'bad');
        return;
      }
    }

    if (sim && !sim.finished && state.phase === 'ops') {
      opsRafId = requestAnimationFrame(opsLoop);
    }
  }

  // Draw initial shop frame before spotlight so canvas is never blank behind the cutout
  renderKopitiamScene(ctx, state, sim, 0, weatherFx);
  launchOpsTour({ auto: true });
  opsRafId = requestAnimationFrame(opsLoop);
}

function launchOpsTour({ auto = false } = {}) {
  if (!sim || state.phase !== 'ops') return null;
  if (auto && (isTutorialDone(state, 'ops_phase') || isTutorialAutoDisabled(state))) return null;
  const steps = getTutorialSteps('ops_phase', { state });
  if (!steps.length) return null;

  sim.acquirePause('tutorial');
  const ctrl = startSpotlightTutorial({
    tourKey: 'ops_phase',
    state,
    steps,
    scope: screens.ops,
    autoLaunch: auto,
    onComplete: () => setTutorialDone(state, 'ops_phase', true),
    onSkip: () => setTutorialDone(state, 'ops_phase', true),
    onClose: () => {
      if (sim) sim.releasePause('tutorial');
      opsLastTs = 0;
    }
  });
  if (!ctrl && sim) {
    sim.releasePause('tutorial');
  }
  return ctrl;
}

let lastStockSig = '';
let lastBoostSig = '';

function updateOpsBoostMeter() {
  if (!sim) return;
  const btn = document.getElementById('btn-ops-boost');
  const label = document.getElementById('ops-boost-label');
  const fill = document.getElementById('ops-boost-fill');
  if (!btn || !label || !fill) return;
  const st = sim.getBaristaBoostStatus();
  const pct = Math.round(st.ratio * 100);
  const iconId = st.state === 'active' ? 'bolt' : st.state === 'cooldown' ? 'hourglass' : 'fire';
  const text =
    st.state === 'active'
      ? `Fokus +${st.speedBonusPct}% (${st.activeLeft.toFixed(1)}s)`
      : st.state === 'cooldown'
        ? `Isi Ulang (${Math.ceil(st.cooldownLeft)}s)`
        : 'Fokus Seduh: SIAP';
  const sig = `${st.state}|${pct}|${text}`;
  if (sig === lastBoostSig) return;
  lastBoostSig = sig;
  btn.classList.toggle('ready', st.state === 'ready');
  btn.classList.toggle('active', st.state === 'active');
  btn.classList.toggle('cooldown', st.state === 'cooldown');
  label.innerHTML = `${renderPixelIconHtml(iconId, '', 14)} ${text}`;
  fill.style.width = `${pct}%`;
}

function updateOpsSidebar() {
  if (!state.dailyLedger || !sim) return;
  const l = state.dailyLedger;
  document.getElementById('live-omzet').textContent = formatRp(l.revenue + l.tips);
  document.getElementById('live-served').textContent = l.servedCount;
  document.getElementById('live-lost').textContent = l.lostCount + l.angryCount;
  document.getElementById('live-sat').textContent = `${l.satisfactionScore}%`;

  const occupied = sim.tables.filter(Boolean).length;
  const maxTables = getTableCapacity(state);
  document.getElementById('live-tables').textContent = `${occupied} / ${maxTables}`;
  document.getElementById('live-illegal').textContent = formatRp(l.illegalSurcharges);

  const sig = INGREDIENTS.map((i) => `${i.id}:${state.stock[i.id] || 0}`).join('|');
  if (sig !== lastStockSig) {
    lastStockSig = sig;
    const stockEl = document.getElementById('live-stock-list');
    stockEl.innerHTML = INGREDIENTS.map((ing) => {
      const qty = state.stock[ing.id] || 0;
      const cls = qty === 0 ? 'stock-status-empty' : qty <= 6 ? 'stock-status-low' : 'stock-status-ok';
      const imgUrl = getIngredientIconUrl(ing.id);
      return `<div class="stock-chip ${cls}"><span class="stock-chip-label"><img src="${imgUrl}" alt="${ing.name}" class="hud-ing-icon" />${ing.name}</span><strong class="mono">${qty}</strong></div>`;
    }).join('');
  }
}

function enterReportPhase() {
  state.dayStartSnapshot = null;
  state.preOpsSnapshot = null;
  showScreen('report');
  saveGame(state);
  sfx.playTrack('report');
  renderNightlyReport(screens.report, state, () => {
    sfx.click();
    if (state.mode === 'sandbox' || state.day < 7) {
      startDay(state.day + 1);
    } else {
      enterEndingPhase();
    }
  });
}

function enterEndlessGameOver(failInfo) {
  const scoreData = computeEndlessScore(state);
  clearSave();
  sfx.playTrack('report');
  if (failInfo.reason === 'retired') sfx.win();
  else sfx.lose();
  showScreen('ending');
  renderEndlessGameOverScreen(screens.ending, state, failInfo, scoreData, {
    onStartSandbox: () => startNewGame('sandbox'),
    onHome: openTitle
  });
}

function enterEndingPhase() {
  const ending = evaluateEnding(state);
  unlockEnding(ending.id);
  triggerAchievement('ending_collector');
  clearSave();
  showScreen('ending');
  sfx.playTrack(ending.badgeClass === 'danger' ? 'cutscene_tension' : 'cutscene_warm');
  renderEndingScreen(screens.ending, state, ending, {
    onOpenGallery: openGallery,
    onReplay: () => startNewGame('story'),
    onStartSandbox: () => startNewGame('sandbox')
  });
}

// ============================================================
// GLOBAL CONTROLS, MODALS & HOTKEYS
// ============================================================

function toggleDashboard() {
  if (state.phase === 'title') return;
  const isHidden = modalDashboard.classList.contains('hidden');
  if (isHidden) {
    closeActiveSpotlight('open_dashboard');
    modalDashboard.classList.remove('hidden');
    renderDashboardModal(document.getElementById('dashboard-root'), state);
    if (sim) sim.acquirePause('dashboard_modal');
    sfx.click();
  } else {
    closeActiveSpotlight('dashboard_close');
    modalDashboard.classList.add('hidden');
    if (sim) {
      sim.releasePause('dashboard_modal');
      opsLastTs = 0;
    }
    sfx.click();
  }
}

function openJournal() {
  if (state.phase === 'title') return;
  closeActiveSpotlight('open_journal');
  renderJournalModal(document.getElementById('journal-root'), state, { toast: showToast });
  modalJournal.classList.remove('hidden');
  if (sim) sim.acquirePause('journal_modal');
  sfx.click();
}

function closeJournal() {
  modalJournal.classList.add('hidden');
  if (sim) {
    sim.releasePause('journal_modal');
    opsLastTs = 0;
  }
  sfx.click();
}

function openGallery() {
  closeActiveSpotlight('open_gallery');
  renderGalleryModal(document.getElementById('gallery-root'));
  modalGallery.classList.remove('hidden');
}

function openScoreboard() {
  closeActiveSpotlight('open_scoreboard');
  renderScoreboardModal(document.getElementById('scoreboard-root'));
  modalScoreboard.classList.remove('hidden');
  if (sim) sim.acquirePause('scoreboard_modal');
}

function closeScoreboard() {
  modalScoreboard.classList.add('hidden');
  if (sim) {
    sim.releasePause('scoreboard_modal');
    opsLastTs = 0;
  }
  sfx.click();
}

function openTitle() {
  showScreen('title');
  sfx.playTrack('title');
  renderTitleScreen(screens.title, {
    onNewGame: (mode) => startNewGame(mode),
    onContinue: continueGame,
    onOpenGallery: openGallery,
    onOpenScoreboard: openScoreboard,
    toast: showToast
  });
}

document.getElementById('btn-journal').onclick = openJournal;
document.getElementById('btn-close-journal').onclick = closeJournal;
document.getElementById('btn-dashboard').onclick = toggleDashboard;
document.getElementById('btn-close-dashboard').onclick = toggleDashboard;
document.getElementById('btn-close-gallery').onclick = () => {
  modalGallery.classList.add('hidden');
  sfx.click();
};
document.getElementById('btn-close-scoreboard').onclick = closeScoreboard;
const hudScoreCard = document.getElementById('hud-score-card');
if (hudScoreCard) {
  hudScoreCard.style.cursor = 'pointer';
  hudScoreCard.onclick = () => {
    if (state.mode === 'sandbox' && state.phase !== 'title') {
      sfx.click();
      openScoreboard();
    }
  };
}

document.getElementById('btn-audio').onclick = () => {
  const muted = sfx.toggleMute();
  document.getElementById('btn-audio').innerHTML = renderPixelIconHtml(muted ? 'sound_off' : 'sound_on', muted ? 'Mati' : 'Aktif', 16);
};

document.getElementById('btn-menu').onclick = () => {
  sfx.click();
  if (opsRafId) {
    cancelAnimationFrame(opsRafId);
    opsRafId = 0;
  }
  if (sim) {
    sim.paused = true;
    sim = null;
  }
  stopActiveCutscene();
  closeActiveSpotlight('menu_exit');
  const mgModal = document.getElementById('modal-minigame');
  if (mgModal) {
    mgModal.classList.add('hidden');
    const mgRoot = document.getElementById('minigame-root');
    if (mgRoot) mgRoot.innerHTML = '';
  }
  saveGame(prepareStateForSave(state));
  openTitle();
};

document.getElementById('kopitiam-canvas').addEventListener('pointerdown', (e) => {
  if (!sim || state.phase !== 'ops') return;
  const c = e.currentTarget;
  const r = c.getBoundingClientRect();
  const mx = ((e.clientX - r.left) / r.width) * 960;
  const my = ((e.clientY - r.top) / r.height) * 580;
  sim.handleCanvasClick(mx, my);
});

document.querySelectorAll('.speed-btn[data-speed]').forEach((btn) => {
  btn.onclick = () => {
    if (!sim) return;
    sim.speed = Number(btn.dataset.speed);
    document.querySelectorAll('.speed-btn[data-speed]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    sfx.click();
  };
});

document.getElementById('btn-ops-pause').onclick = () => {
  if (!sim) return;
  const nextManualPaused = !isOpsPauseActive();
  if (nextManualPaused) sim.acquirePause('manual');
  else {
    sim.releasePause('manual');
    opsLastTs = 0;
  }
  setPauseButtonState(nextManualPaused);
  sfx.click();
};

const opsTourReplayBtn = document.getElementById('btn-ops-tour-replay');
if (opsTourReplayBtn) {
  opsTourReplayBtn.onclick = () => {
    if (!sim || state.phase !== 'ops') return;
    setTutorialDone(state, 'ops_phase', false);
    sfx.click();
    launchOpsTour({ auto: false });
  };
}

document.getElementById('btn-ops-skip').onclick = () => {
  if (!sim) return;
  sfx.click();
  sim.fastForwardToClose();
};

const opsBoostBtn = document.getElementById('btn-ops-boost');
if (opsBoostBtn) {
  opsBoostBtn.onclick = () => {
    opsBoostBtn.blur();
    if (!sim || state.phase !== 'ops') return;
    const res = sim.activateBaristaBoost();
    if (!res.ok && res.reason === 'cooldown') {
      sfx.click();
    }
    updateOpsBoostMeter();
  };
}

function isAnyModalOpen() {
  const mgModal = document.getElementById('modal-minigame');
  return [modalDashboard, modalJournal, modalGallery, modalScoreboard, mgModal].some(
    (m) => m && !m.classList.contains('hidden')
  );
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && state.phase !== 'title') {
    const mgOpen = !document.getElementById('modal-minigame').classList.contains('hidden');
    if (mgOpen) return;
    e.preventDefault();
    toggleDashboard();
  } else if (e.code === 'Space' && state.phase === 'ops' && sim && !sim.paused && !sim.finished && !isAnyModalOpen()) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    e.preventDefault();
    const res = sim.activateBaristaBoost();
    if (!res.ok && res.reason === 'cooldown') {
      sfx.click();
    }
    updateOpsBoostMeter();
  } else if (e.key === 'Escape') {
    if (!modalDashboard.classList.contains('hidden')) toggleDashboard();
    if (!modalJournal.classList.contains('hidden')) closeJournal();
    if (!modalGallery.classList.contains('hidden')) modalGallery.classList.add('hidden');
    if (modalScoreboard && !modalScoreboard.classList.contains('hidden')) closeScoreboard();
  }
});

openTitle();

// Instant Post-Minigame Anime Cutscene Preview Hook (?preview_mg_cutscene=day1_banner:win | day1_banner:lose | day3_ormas:win | day3_ormas:lose)
let stopCutscenePreview = null;
window.previewMinigameCutscene = (minigameId = 'day1_banner', won = true) => {
  if (typeof stopCutscenePreview === 'function') stopCutscenePreview();
  const modalEl = document.getElementById('modal-minigame');
  const contentEl = document.getElementById('minigame-root');
  stopCutscenePreview = previewMinigameResultCutscene(modalEl, contentEl, minigameId, Boolean(won), state);
  return stopCutscenePreview;
};
// Instant Day 7 Bank Duel Preview Hook (?preview_day7=1 or window.previewDay7Duel())
window.previewDay7Duel = (customOverrides = {}) => {
  const sample = createInitialState('story');
  sample.day = 7;
  sample.phase = 'minigame';
  sample.percaya = customOverrides.percaya ?? 7;
  sample.data = customOverrides.data ?? 6;
  const targetKas = customOverrides.kas ?? 5500000;
  const deltaKas = targetKas - sample.kas;
  if (deltaKas !== 0) {
    recordCashTransaction(sample, 'revenue', deltaKas, 'Preview Sidang Hari 7');
  }
  sample.history = customOverrides.history || [
    { day: 1, revenue: 1800000, cogs: 580000, tips: 65000, vipBonus: 0, opex: 95000, payroll: 95000 },
    { day: 2, revenue: 2100000, cogs: 670000, tips: 70000, vipBonus: 0, opex: 95000, payroll: 95000 },
    { day: 3, revenue: 1950000, cogs: 630000, tips: 60000, vipBonus: 0, opex: 95000, payroll: 95000 },
    { day: 4, revenue: 2050000, cogs: 660000, tips: 75000, vipBonus: 0, opex: 95000, payroll: 95000 },
    { day: 5, revenue: 2100000, cogs: 660000, tips: 80000, vipBonus: 0, opex: 95000, payroll: 95000 }
  ];
  state = sample;
  updateHud();
  launchMinigame('day7_duel', state, (won) => {
    showToast(`Preview Sidang Hari 7 selesai: ${won ? 'MENANG' : 'KALAH'}`, won ? 'good' : 'bad');
  });
};

try {
  const params = new URLSearchParams(window.location.search);
  const spec = params.get('preview_mg_cutscene');
  if (spec) {
    const [mgId, outcome] = spec.split(':');
    const isWin = String(outcome || 'win').toLowerCase() !== 'lose';
    window.previewMinigameCutscene(mgId || 'day1_banner', isWin);
  } else if (params.get('preview_day7') === '1') {
    window.previewDay7Duel();
  }
} catch {
  // Ignore URL query parsing errors in non-browser environments
}
