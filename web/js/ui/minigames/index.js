// KOHPITIAM — Minigame Registry & Launcher (12 Modules: 7 Story + 5 Endless)

import { MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import { closeActiveSpotlight } from '../tutorialSpotlight.js';
import { showMinigameResult } from './shared.js';
import { runDay1Banner } from './day1_banner.js';
import { runDay2Jukir } from './day2_jukir.js';
import { runDay3Ormas } from './day3_ormas.js';
import { runDay4Traffic } from './day4_traffic.js';
import { runDay5Rats } from './day5_rats.js';
import { runDay6Audit } from './day6_audit.js';
import { runDay7Duel } from './day7_duel.js';
import { runEndlessEspressoRush } from './endless_espresso_rush.js';
import { runEndlessBpomInspect } from './endless_bpom_inspect.js';
import { runEndlessFakeQris } from './endless_fake_qris.js';
import { runEndlessBlackout } from './endless_blackout.js';
import { runEndlessFlashViral } from './endless_flash_viral.js';

export const MINIGAME_REGISTRY = {
  day1_banner: (root, _state, finish) => runDay1Banner(root, finish),
  day2_jukir: (root, _state, finish) => runDay2Jukir(root, finish),
  day3_ormas: (root, _state, finish) => runDay3Ormas(root, finish),
  day4_traffic: (root, _state, finish) => runDay4Traffic(root, finish),
  day5_rats: (root, _state, finish) => runDay5Rats(root, finish),
  day6_audit: (root, _state, finish) => runDay6Audit(root, finish),
  day7_duel: (root, state, finish) => runDay7Duel(root, state, finish),
  endless_espresso_rush: (root, state, finish) => runEndlessEspressoRush(root, state, finish),
  endless_bpom_inspect: (root, state, finish) => runEndlessBpomInspect(root, state, finish),
  endless_fake_qris: (root, state, finish) => runEndlessFakeQris(root, state, finish),
  endless_blackout: (root, state, finish) => runEndlessBlackout(root, state, finish),
  endless_flash_viral: (root, state, finish) => runEndlessFlashViral(root, state, finish)
};

export const MINIGAME_META = {
  day1_banner: { id: 'day1_banner', mood: 'dawn', iconId: 'scissors', category: 'action', stageType: 'canvas' },
  day2_jukir: { id: 'day2_jukir', mood: 'dawn', iconId: 'whistle', category: 'action', stageType: 'canvas' },
  day3_ormas: { id: 'day3_ormas', mood: 'golden', iconId: 'gavel', category: 'debate', stageType: 'hybrid' },
  day4_traffic: { id: 'day4_traffic', mood: 'dawn', iconId: 'pickup', category: 'tactical', stageType: 'hybrid' },
  day5_rats: { id: 'day5_rats', mood: 'night', iconId: 'broom', category: 'action', stageType: 'canvas' },
  day6_audit: { id: 'day6_audit', mood: 'morning', iconId: 'magnifier', category: 'debate', stageType: 'hybrid' },
  day7_duel: { id: 'day7_duel', mood: 'bank', iconId: 'gavel', category: 'debate', stageType: 'hybrid' },
  endless_espresso_rush: { id: 'endless_espresso_rush', mood: 'morning', iconId: 'valve', category: 'crisis', stageType: 'canvas' },
  endless_bpom_inspect: { id: 'endless_bpom_inspect', mood: 'morning', iconId: 'magnifier', category: 'crisis', stageType: 'hybrid' },
  endless_fake_qris: { id: 'endless_fake_qris', mood: 'golden', iconId: 'qris', category: 'debate', stageType: 'hybrid' },
  endless_blackout: { id: 'endless_blackout', mood: 'night', iconId: 'bolt', category: 'crisis', stageType: 'hybrid' },
  endless_flash_viral: { id: 'endless_flash_viral', mood: 'golden', iconId: 'camera', category: 'crisis', stageType: 'hybrid' }
};

export const ENDLESS_MINIGAME_POOL = [
  {
    id: 'endless_espresso_rush',
    iconId: 'valve',
    title: 'LEDAKAN MESIN ESPRESSO!',
    get desc() {
      const cfg = MINIGAME_BALANCE.endless_espresso_rush;
      return `Tekanan uap ketel melonjak — tahan di zona hijau (salah -${cfg.missTimePenaltySec} detik)!`;
    }
  },
  {
    id: 'endless_bpom_inspect',
    iconId: 'magnifier',
    title: 'SIDAK MENDADAK DINAS KESEHATAN!',
    get desc() {
      const cfg = MINIGAME_BALANCE.endless_bpom_inspect;
      return `Bersihkan ${cfg.targetBadItems} pelanggaran higienitas dapur dalam ${cfg.baseDurationSec} detik (salah -${cfg.wrongClickTimePenaltySec} detik)!`;
    }
  },
  {
    id: 'endless_fake_qris',
    iconId: 'qris',
    title: 'SERANGAN STRUK QRIS PALSU!',
    get desc() {
      const cfg = MINIGAME_BALANCE.endless_fake_qris;
      return `Verifikasi ${cfg.minCorrectToWin}/${cfg.totalCases} bukti transfer QRIS dalam ${cfg.durationSec} detik sebelum kas bocor!`;
    }
  },
  {
    id: 'endless_blackout',
    iconId: 'bolt',
    title: 'MATI LAMPU TOTAL!',
    get desc() {
      const cfg = MINIGAME_BALANCE.endless_blackout;
      return `Nyalakan sekring anjlok & pompa genset hingga ${cfg.targetPower}% dalam ${cfg.durationSec} detik!`;
    }
  },
  {
    id: 'endless_flash_viral',
    iconId: 'camera',
    title: 'ANTREAN VIRAL TIKTOK MEMBLUDAK!',
    get desc() {
      const cfg = MINIGAME_BALANCE.endless_flash_viral;
      return `Rakit ${cfg.targetOrders} pesanan kilat dalam ${cfg.durationSec} detik (salah urutan -${cfg.wrongStepTimePenaltySec} detik)!`;
    }
  },
  {
    id: 'day1_banner',
    iconId: 'scissors',
    title: 'SABOTASE SPANDUK RIVAL!',
    get desc() {
      const cfg = MINIGAME_BALANCE.day1_banner;
      return `Potong ${cfg.knotCount} tali spanduk rival & pasang papan Hok Seng dalam ${cfg.durationSec} detik!`;
    }
  },
  {
    id: 'day2_jukir',
    iconId: 'whistle',
    title: 'SERBUAN JUKIR PUNGLI!',
    get desc() {
      const cfg = MINIGAME_BALANCE.day2_jukir;
      return `Tepok ${cfg.targetHits} jukir pungli dalam ${cfg.durationSec} detik tanpa mengenai warga!`;
    }
  },
  {
    id: 'day3_ormas',
    iconId: 'gavel',
    title: 'PROPOSAL PUNGLI ORMAS!',
    get desc() {
      const cfg = MINIGAME_BALANCE.day3_ormas;
      return `Patahkan ${cfg.claimCount} klaim fiktif dalam ${cfg.durationSec} detik (salah bukti -${cfg.wrongMatchTimePenaltySec} detik)!`;
    }
  },
  {
    id: 'day4_traffic',
    iconId: 'pickup',
    title: 'MACET TOTAL LOGISTIK!',
    get desc() {
      const cfg = MINIGAME_BALANCE.day4_traffic;
      return `Pandu pikap bahan segar lewat gang tikus dalam ${cfg.durationSec} detik!`;
    }
  },
  {
    id: 'day5_rats',
    iconId: 'broom',
    title: 'SERANGAN TIKUS GUDANG!',
    get desc() {
      const cfg = MINIGAME_BALANCE.day5_rats;
      return `Pertahankan gudang kopi & roti selama ${cfg.durationSec} detik (HP Stok ${cfg.initialHp}%)!`;
    }
  },
  {
    id: 'day6_audit',
    iconId: 'magnifier',
    title: 'AUDIT SURAT SENGKETA!',
    get desc() {
      const cfg = MINIGAME_BALANCE.day6_audit;
      return `Bongkar ${cfg.targetSpots} kejanggalan surat somasi palsu dalam ${cfg.durationSec} detik!`;
    }
  }
];

// Daily chance to trigger a crisis minigame in Hardcore Endless / Sandbox mode
export function rollEndlessMinigame(state) {
  const trigger = MINIGAME_BALANCE.endlessTrigger;
  if (!state || state.mode !== 'sandbox' || state.day < trigger.minDay) return null;
  if (Math.random() >= trigger.dailyChance) {
    state.endlessDaysSinceMg = (state.endlessDaysSinceMg || 0) + 1;
    return null;
  }
  const candidates = ENDLESS_MINIGAME_POOL.filter((m) => m.id !== state.lastEndlessMgId);
  const pick = candidates[Math.floor(Math.random() * candidates.length)] || ENDLESS_MINIGAME_POOL[0];
  state.lastEndlessMgId = pick.id;
  state.endlessDaysSinceMg = 0;
  return pick;
}

export function launchMinigame(minigameId, state, onComplete) {
  closeActiveSpotlight('minigame_start');
  const modal = document.getElementById('modal-minigame');
  const root = document.getElementById('minigame-root');
  modal.classList.remove('hidden');
  root.innerHTML = '';

  // Dedicated high-energy OST per minigame category!
  if (['day3_ormas', 'day6_audit', 'day7_duel', 'endless_fake_qris'].includes(minigameId)) {
    sfx.playTrack('mg_debate');
  } else if (minigameId && minigameId.startsWith('endless_')) {
    sfx.playTrack('mg_crisis');
  } else {
    sfx.playTrack('mg_action');
  }

  const finish = (won, extra = {}) => {
    if (won) sfx.win();
    else sfx.lose();
    showMinigameResult(root, minigameId, won, extra, state, (finalExtra) => {
      modal.classList.add('hidden');
      root.innerHTML = '';
      onComplete(won, { ...extra, ...finalExtra });
    });
  };

  const runner = MINIGAME_REGISTRY[minigameId];
  if (runner) {
    runner(root, state, finish);
  } else {
    finish(true);
  }
}
