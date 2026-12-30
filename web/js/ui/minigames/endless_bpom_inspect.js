// ENDLESS HARDCORE MINIGAME 2: SIDAK KEBERSIHAN DAPUR — 3-Layer Pixel-Art Kitchen Inspection Rack (ASFTU × Stardew)

import { MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import { getArtImage, getIngredientIconUrl, getPortraitUrl } from '../../render/pixelArtAtlas.js';
import {
  createGameFeelEngine,
  createThreeLayerScene,
  drawContactShadow,
  drawDiegeticComboMeter,
  drawKopitiamTilesTexture,
  drawMinigamePixelIcon,
  drawOrderedDither,
  drawWarmPixelFrame,
  drawWoodGrainTexture,
  renderMinigamePixelIcon,
  snapPx,
  WARM_OUTLINE
} from '../../render/minigameVisualKit.js';
import {
  renderMinigameComboMeter,
  renderMinigameTimerBar,
  showMinigameOutcomeBanner,
  shuffleCards,
  spawnMinigameFloatPop,
  triggerStageShake,
  updateMinigameComboMeter,
  updateMinigameTimerBar
} from './shared.js';

const STAGE_W = 820;
const STAGE_H = 430;

// 4 columns x 3 physical shelves on the kitchen inspection wall/counter
const COLS = 4;
const ROWS = 3;
const SHELF_START_X = 36;
const SHELF_START_Y = 58;
const SLOT_W = 178;
const SLOT_H = 114;
const SLOT_GAP_X = 12;
const SLOT_GAP_Y = 10;

export function runEndlessBpomInspect(root, state, finish) {
  const cfg = MINIGAME_BALANCE.endless_bpom_inspect;
  const week = Math.max(1, Math.floor(((state?.day || 1) - 1) / 7) + 1);
  const maxDuration = Math.max(cfg.minDurationSec, cfg.baseDurationSec - Math.floor(week / cfg.weekPerSecReduction));
  let timeLeft = maxDuration;
  let ended = false;
  let finishing = false;
  let rafId = 0;
  let finishTimeout = 0;
  let lastTs = 0;
  let elapsed = 0;

  const items = shuffleCards([
    { key: 'cockroach', name: 'Kecoa di Kolong', tag: 'HAMA', bad: true },
    { key: 'spoiled_milk', name: 'Susu Basi (Lewat)', tag: 'EXP 2024', bad: true },
    { key: 'moldy_sponge', name: 'Spons Berjamur', tag: 'JAMUR', bad: true },
    { key: 'moldy_bread', name: 'Roti Berbintik Hijau', tag: 'BASI', bad: true },
    { key: 'unlabeled_syrup', name: 'Sirup Tanpa Label', tag: 'NO LABEL', bad: true },
    { key: 'open_trash', name: 'Sampah Terbuka', tag: 'BAU', bad: true },
    { key: 'rusty_pan', name: 'Wajan Berkarat', tag: 'KARAT', bad: true },
    { key: 'kopi', atlasIng: 'kopi', name: 'Biji Kopi Segar', tag: 'OK • 2027', bad: false },
    { key: 'esgula', atlasIng: 'esgula', name: 'Es Kristal Tertutup', tag: 'STERIL', bad: false },
    { key: 'telur', atlasIng: 'telur', name: 'Telur Berstempel', tag: 'SEGAR', bad: false },
    { key: 'hand_soap', name: 'Sabun Cuci Tangan', tag: 'HIGIENIS', bad: false },
    { key: 'sterile_cup', name: 'Cangkir Steril', tag: 'BERSIH', bad: false }
  ]).map((item, index) => ({
    ...item,
    index,
    cleaned: false,
    wrongFlashT: 0,
    stampKind: null, // 'tarik' | 'lulus'
    stampT: 0
  }));

  // Preload 32-bit data-URI ingredient icons for clean jars (zero network requests!)
  const atlasImgs = {};
  if (typeof Image !== 'undefined') {
    for (const ingId of ['kopi', 'esgula', 'telur']) {
      const url = getIngredientIconUrl(ingId);
      if (url) {
        const im = new Image();
        im.src = url;
        atlasImgs[ingId] = im;
      }
    }
  }

  const totalBad = items.filter((i) => i.bad).length;
  let cleaned = 0;
  let combo = 0;

  let mouse = { x: STAGE_W / 2, y: STAGE_H / 2, inside: false };
  let cursorIdx = 0;
  let hoverIdx = -1;

  const getHygieneGrade = (cnt) => {
    const ratio = cnt / Math.max(1, totalBad);
    if (ratio >= 1) return { grade: 'A+', color: '#52B788' };
    if (ratio >= 0.72) return { grade: 'A', color: '#8BF5CB' };
    if (ratio >= 0.5) return { grade: 'B', color: '#FFD166' };
    if (ratio >= 0.25) return { grade: 'C', color: '#F2A65A' };
    return { grade: 'D', color: '#FF8585' };
  };

  function slotRect(idx) {
    const col = idx % COLS;
    const row = Math.floor(idx / COLS);
    return {
      x: SHELF_START_X + col * (SLOT_W + SLOT_GAP_X),
      y: SHELF_START_Y + row * (SLOT_H + SLOT_GAP_Y),
      w: SLOT_W,
      h: SLOT_H
    };
  }

  root.innerHTML = `
    <div class="mg-stage-shell mg-pixel-shell" id="mge2-stage">
      <div class="mg-header">
        <div>
          <span class="pixel-badge danger">KRISIS ENDLESS • SIDAK DAPUR KOPITIAM</span>
          <h2 style="margin-top:6px;display:flex;align-items:center;gap:8px;">
            ${renderMinigamePixelIcon('magnifier', '', 22)} Sidak Mendadak Dinas Kesehatan!
          </h2>
        </div>
        <div class="mg-hud-right">
          ${renderMinigameComboMeter('mge2-combo')}
          <span id="mge2-grade" class="mge2-grade-pill">NILAI: D</span>
          <span id="mge2-count" class="pixel-badge gold">BERSIHKAN: 0 / ${totalBad}</span>
          <div id="mge2-timer" class="mg-timer">${timeLeft}s</div>
        </div>
      </div>
      ${renderMinigameTimerBar('mge2-tbar', 'gold')}

      <div class="mg-canvas-frame">
        <canvas id="mge2-canvas" class="mg-canvas mg-stage-canvas" width="${STAGE_W}" height="${STAGE_H}"></canvas>
      </div>

      <div class="mg-stage-footer">
        <img src="${getPortraitUrl('awen')}" class="mg-res-portrait" style="width:40px;height:40px;" alt="Awen" />
        <div id="mge2-note" class="mg-footer-msg">
          Sorot rak dengan <strong>senter & kaca pembesar</strong>, klik <strong>HANYA ${totalBad} item kotor/basi</strong>! Bahan bersih = penalti <strong>-${cfg.wrongClickTimePenaltySec} detik</strong>!
        </div>
        <img src="${getPortraitUrl('kaksiti')}" class="mg-res-portrait" style="width:40px;height:40px;" alt="Kak Siti" />
      </div>
    </div>
  `;

  const stageEl = root.querySelector('#mge2-stage');
  const canvas = root.querySelector('#mge2-canvas');
  const countEl = root.querySelector('#mge2-count');
  const gradeEl = root.querySelector('#mge2-grade');
  const timerEl = root.querySelector('#mge2-timer');
  const noteEl = root.querySelector('#mge2-note');

  const scene = createThreeLayerScene(canvas, STAGE_W, STAGE_H, 'morning');
  const feel = createGameFeelEngine();

  function inspectSlot(idx) {
    if (ended || finishing) return;
    if (idx < 0 || idx >= items.length) return;
    const it = items[idx];
    if (it.cleaned) return;

    cursorIdx = idx;
    const sr = slotRect(idx);
    const cx = sr.x + sr.w / 2;
    const cy = sr.y + sr.h / 2;

    if (it.bad) {
      const executeClean = () => {
        if (ended || finishing || it.cleaned) return;
        it.cleaned = true;
        it.stampKind = 'tarik';
        it.stampT = 1;
        cleaned++;
        combo++;
        updateMinigameComboMeter(root, 'mge2-combo', combo);
        sfx.stamp();
        sfx.mgCombo(combo);
        feel.triggerHitstop(60);
        feel.triggerDirectionalShake(0, 5, 0.18);
        feel.triggerSquash(`slot_${idx}`, 1.24, 0.78, 0.26);
        feel.triggerSquash('grade_board', 1.2, 0.85, 0.24);
        // Spore dust puff + clean sparkle burst
        feel.spawnParticles(cx, cy - 8, 'dust', 10);
        feel.spawnParticles(cx, cy - 10, 'good', 14);
        feel.spawnFloatNumber(cx, cy - 18, `TARIK! (${cleaned}/${totalBad})`, '#8BF5CB', { size: 14 });
        spawnMinigameFloatPop(stageEl, `BERSIH! (${cleaned}/${totalBad})`, 'good');

        if (countEl) countEl.textContent = `BERSIHKAN: ${cleaned} / ${totalBad}`;
        const g = getHygieneGrade(cleaned);
        if (gradeEl) {
          gradeEl.textContent = `NILAI: ${g.grade}`;
          if (gradeEl.style) {
            gradeEl.style.color = g.color;
            gradeEl.style.borderColor = g.color;
          }
        }
        if (noteEl) {
          noteEl.innerHTML = `<strong class="text-good">${it.name} ditarik & dibersihkan! Sisa ${totalBad - cleaned} temuan kotor.</strong>`;
        }
        if (cleaned >= totalBad) {
          finishing = true;
          clearInterval(timerInt);
          sfx.mgSuccess(2);
          sfx.mgWhoosh(1);
          feel.spawnParticles(STAGE_W / 2, 120, 'spark', 24);
          showMinigameOutcomeBanner(stageEl, true, 'SERTIFIKAT HIGIENIS A+!', 'Seluruh pelanggaran dapur bersih tuntas!');
          finishTimeout = setTimeout(() => endGame(true), 700);
        }
      };
      feel.triggerSquash(`slot_${idx}`, 0.9, 1.12, 0.12);
      feel.scheduleAnticipation(42, executeClean);
      if (typeof window === 'undefined' || !window.requestAnimationFrame) executeClean();
    } else {
      combo = 0;
      it.wrongFlashT = 0.55;
      it.stampKind = 'lulus';
      it.stampT = 1;
      updateMinigameComboMeter(root, 'mge2-combo', combo);
      timeLeft = Math.max(cfg.minTimeAfterPenaltySec, timeLeft - cfg.wrongClickTimePenaltySec);
      if (timerEl) {
        timerEl.textContent = `${timeLeft}s`;
        if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
      }
      updateMinigameTimerBar(root, 'mge2-tbar', timeLeft, maxDuration, cfg.urgentSec);
      sfx.mgBuzz();
      feel.triggerDirectionalShake(9, 3, 0.24);
      feel.triggerSquash(`slot_${idx}`, 1.22, 0.8, 0.22);
      feel.spawnParticles(cx, cy - 8, 'bad', 12);
      feel.spawnFloatNumber(cx, cy - 18, `-${cfg.wrongClickTimePenaltySec} DETIK!`, '#FFB0B0', { size: 15 });
      triggerStageShake(stageEl, 'hard');
      spawnMinigameFloatPop(stageEl, `-${cfg.wrongClickTimePenaltySec} DETIK!`, 'bad');
      if (noteEl) {
        noteEl.innerHTML = `<strong class="text-danger">${it.name} itu bahan BERSIH (LULUS)! Waktu berkurang -${cfg.wrongClickTimePenaltySec} detik!</strong>`;
      }
    }
  }

  function getLogicalPoint(e) {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * STAGE_W,
      y: ((e.clientY - rect.top) / rect.height) * STAGE_H
    };
  }

  function findSlotAt(mx, my) {
    for (let i = 0; i < items.length; i++) {
      const sr = slotRect(i);
      if (mx >= sr.x && mx <= sr.x + sr.w && my >= sr.y && my <= sr.y + sr.h) return i;
    }
    return -1;
  }

  if (canvas) {
    canvas.onpointermove = (e) => {
      const pt = getLogicalPoint(e);
      if (!pt) return;
      mouse = { x: pt.x, y: pt.y, inside: true };
      hoverIdx = findSlotAt(pt.x, pt.y);
      if (hoverIdx >= 0) cursorIdx = hoverIdx;
    };
    canvas.onpointerleave = () => {
      mouse.inside = false;
      hoverIdx = -1;
    };
    canvas.onpointerdown = (e) => {
      if (ended || finishing) return;
      const pt = getLogicalPoint(e);
      if (!pt) return;
      mouse = { x: pt.x, y: pt.y, inside: true };
      const idx = findSlotAt(pt.x, pt.y);
      if (idx >= 0) inspectSlot(idx);
    };
    // Deterministic test hook (zero impact on normal gameplay)
    canvas._bpomInspectSlot = inspectSlot;
    canvas._bpomItems = items;
  }

  const onKeyDown = (e) => {
    if (ended || finishing) return;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      cursorIdx = (cursorIdx + 1) % items.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      cursorIdx = (cursorIdx + items.length - 1) % items.length;
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      cursorIdx = (cursorIdx + COLS) % items.length;
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      cursorIdx = (cursorIdx + items.length - COLS) % items.length;
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      inspectSlot(cursorIdx);
    }
    const sr = slotRect(cursorIdx);
    mouse = { x: sr.x + sr.w / 2, y: sr.y + sr.h / 2, inside: true };
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKeyDown);
  }

  // ============================================================
  // PIXEL-ART JARS, DEFECTIVE ITEMS, SPORES & FLASHLIGHT RENDERERS
  // ============================================================

  function drawItemPixelSprite(ctx, it, cx, cy, t) {
    const ix = snapPx(cx);
    const iy = snapPx(cy);
    drawContactShadow(ctx, ix, iy + 22, 24, 6, 'morning');

    if (it.cleaned) {
      // Sparkling sterilized spot with animated pixel stars
      const pulse = 0.75 + Math.sin(t * 7 + it.index) * 0.25;
      ctx.save();
      ctx.globalAlpha = pulse;
      drawMinigamePixelIcon(ctx, 'star', ix, iy - 4, 24);
      drawMinigamePixelIcon(ctx, 'star', ix - 18, iy + 8, 12);
      drawMinigamePixelIcon(ctx, 'star', ix + 18, iy - 12, 12);
      ctx.restore();
      return;
    }

    // Clean Atlas Jar items (kopi, esgula, telur)
    if (it.atlasIng) {
      // Glass apothecary jar with wooden lid & crisp paper label
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(ix - 24, iy - 24, 48, 46);
      ctx.fillStyle = '#7A4A28';
      ctx.fillRect(ix - 20, iy - 28, 40, 8);
      ctx.fillStyle = '#A86E3E';
      ctx.fillRect(ix - 18, iy - 27, 36, 3);
      ctx.fillStyle = 'rgba(218, 242, 248, 0.85)';
      ctx.fillRect(ix - 22, iy - 20, 44, 40);
      // Draw 32-bit ingredient icon inside jar if loaded, else crisp colored pixel fill
      const img = atlasImgs[it.atlasIng];
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, ix - 18, iy - 18, 36, 36);
      } else {
        ctx.fillStyle = it.atlasIng === 'kopi' ? '#5C3A21' : it.atlasIng === 'esgula' ? '#9BD4F5' : '#F4E7CB';
        ctx.fillRect(ix - 14, iy - 12, 28, 24);
      }
      // Specular glass streak
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.fillRect(ix - 18, iy - 16, 4, 22);
      return;
    }

    // Handcrafted pixel art sprites for remaining kitchen items (warm #2A1A14 outline)
    const bob = snapPx(Math.sin(t * 5 + it.index) * 1.2);
    switch (it.key) {
      case 'cockroach': {
        const wig = snapPx(Math.sin(t * 16 + it.index) * 2);
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(ix - 14, iy - 12 + bob, 28, 26);
        ctx.fillStyle = '#6B3418';
        ctx.fillRect(ix - 12, iy - 8 + bob, 24, 20);
        ctx.fillStyle = '#4A210D';
        ctx.fillRect(ix - 8, iy - 15 + bob, 16, 8);
        // Animated antennae & legs
        ctx.strokeStyle = WARM_OUTLINE.primary;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ix - 5, iy - 15 + bob); ctx.lineTo(ix - 18, iy - 24 + wig);
        ctx.moveTo(ix + 5, iy - 15 + bob); ctx.lineTo(ix + 18, iy - 24 - wig);
        ctx.moveTo(ix - 12, iy - 2 + bob); ctx.lineTo(ix - 22, iy - 6 + bob);
        ctx.moveTo(ix - 12, iy + 6 + bob); ctx.lineTo(ix - 22, iy + 10 + bob);
        ctx.moveTo(ix + 12, iy - 2 + bob); ctx.lineTo(ix + 22, iy - 6 + bob);
        ctx.moveTo(ix + 12, iy + 6 + bob); ctx.lineTo(ix + 22, iy + 10 + bob);
        ctx.stroke();
        break;
      }
      case 'spoiled_milk': {
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(ix - 16, iy - 22, 32, 44);
        ctx.fillStyle = '#D9E4C7';
        ctx.fillRect(ix - 14, iy - 16, 28, 36);
        ctx.fillStyle = '#84A955';
        ctx.fillRect(ix - 14, iy - 4, 28, 14);
        ctx.fillStyle = '#3F6212';
        ctx.fillRect(ix - 10, iy - 20, 20, 4);
        // Rising sour stink fumes
        const sp = (((t * 1.1 + it.index) % 1) + 1) % 1;
        ctx.fillStyle = `rgba(132, 204, 22, ${(1 - sp) * 0.8})`;
        ctx.fillRect(snapPx(ix - 6 + Math.sin(t * 6) * 3), snapPx(iy - 24 - sp * 14), 4, 4);
        ctx.fillRect(snapPx(ix + 6 - Math.sin(t * 6) * 3), snapPx(iy - 22 - sp * 12), 3, 3);
        break;
      }
      case 'moldy_sponge': {
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(ix - 22, iy - 10, 44, 26);
        ctx.fillStyle = '#D9B44A';
        ctx.fillRect(ix - 20, iy - 8, 40, 16);
        ctx.fillStyle = '#4D7C0F';
        ctx.fillRect(ix - 20, iy + 8, 40, 6);
        // Green mold colonies
        ctx.fillStyle = '#365314';
        ctx.fillRect(ix - 14, iy - 4, 8, 6);
        ctx.fillRect(ix + 4, iy - 6, 9, 7);
        ctx.fillStyle = '#84CC16';
        ctx.fillRect(ix - 2, iy + 1, 6, 4);
        break;
      }
      case 'moldy_bread': {
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(ix - 20, iy - 18, 40, 38);
        ctx.fillStyle = '#C99652';
        ctx.fillRect(ix - 18, iy - 16, 36, 34);
        ctx.fillStyle = '#F2E5C8';
        ctx.fillRect(ix - 14, iy - 10, 28, 24);
        // Mold patches + drifting spores
        ctx.fillStyle = '#3F6212';
        ctx.fillRect(ix - 9, iy - 5, 8, 8);
        ctx.fillRect(ix + 2, iy + 2, 9, 8);
        ctx.fillStyle = '#84CC16';
        ctx.fillRect(ix - 6, iy - 3, 3, 3);
        break;
      }
      case 'unlabeled_syrup': {
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(ix - 8, iy - 26, 16, 8);
        ctx.fillRect(ix - 16, iy - 18, 32, 40);
        ctx.fillStyle = '#9333EA';
        ctx.fillRect(ix - 6, iy - 24, 12, 6);
        ctx.fillStyle = '#C084FC';
        ctx.fillRect(ix - 14, iy - 16, 28, 36);
        // Blank peeling label with "?"
        ctx.fillStyle = '#FEF3C7';
        ctx.fillRect(ix - 11, iy - 4, 22, 16);
        ctx.fillStyle = '#991B1B';
        ctx.font = '800 13px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('?', ix, iy + 9);
        break;
      }
      case 'open_trash': {
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(ix - 18, iy - 14, 36, 36);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(ix - 16, iy - 10, 32, 30);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(ix - 20, iy - 16, 34, 5); // Tilted open lid
        ctx.fillStyle = '#334155';
        ctx.fillRect(ix - 8, iy - 4, 3, 18);
        ctx.fillRect(ix, iy - 4, 3, 18);
        ctx.fillRect(ix + 8, iy - 4, 3, 18);
        // Buzzing fly above open bin
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(snapPx(ix + Math.sin(t * 11) * 10), snapPx(iy - 22 + Math.cos(t * 14) * 3), 3, 3);
        break;
      }
      case 'rusty_pan': {
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.beginPath();
        ctx.arc(ix - 4, iy + 2, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(ix - 4, iy + 2, 16, 0, Math.PI * 2);
        ctx.fill();
        // Rust stains
        ctx.fillStyle = '#9A3412';
        ctx.fillRect(ix - 13, iy - 6, 12, 10);
        ctx.fillRect(ix - 2, iy + 2, 10, 9);
        ctx.fillStyle = '#C2410C';
        ctx.fillRect(ix - 10, iy - 3, 5, 5);
        // Handle
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(ix + 12, iy - 8, 18, 7);
        ctx.fillStyle = '#7A4A28';
        ctx.fillRect(ix + 14, iy - 6, 14, 3);
        break;
      }
      case 'hand_soap': {
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(ix - 14, iy - 14, 28, 36);
        ctx.fillRect(ix - 5, iy - 24, 14, 10);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(ix - 12, iy - 12, 24, 32);
        ctx.fillStyle = '#F0F9FF';
        ctx.fillRect(ix - 8, iy - 4, 16, 14);
        ctx.fillStyle = '#0284C7';
        ctx.fillRect(ix - 2, iy - 1, 4, 8);
        ctx.fillRect(ix - 4, iy + 1, 8, 4);
        break;
      }
      default: {
        // Sterile porcelain kopitiam cup
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(ix - 18, iy + 12, 36, 8);
        ctx.fillRect(ix - 14, iy - 12, 26, 24);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(ix - 12, iy - 10, 22, 20);
        ctx.fillStyle = '#2E7D63';
        ctx.fillRect(ix - 12, iy - 3, 22, 4);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(ix - 16, iy + 14, 32, 4);
        drawMinigamePixelIcon(ctx, 'star', ix + 16, iy - 14, 12);
        break;
      }
    }

    // Subtle floating green spore motes over uncleaned bad items
    if (it.bad) {
      const p = (((t * 0.75 + it.index * 0.21) % 1) + 1) % 1;
      ctx.fillStyle = `rgba(132, 204, 22, ${(Math.sin(p * Math.PI) * 0.65).toFixed(2)})`;
      ctx.fillRect(snapPx(ix - 12 + Math.sin(t * 3 + it.index) * 8), snapPx(iy - 14 - p * 14), 3, 3);
    }
  }

  function drawInspectorFlashlight(ctx, mx, my) {
    const ix = snapPx(mx);
    const iy = snapPx(my);
    ctx.save();
    // Bright warm inspection beam halo
    ctx.globalCompositeOperation = 'screen';
    const cone = ctx.createRadialGradient(ix, iy, 12, ix, iy, 96);
    cone.addColorStop(0, 'rgba(255, 248, 214, 0.34)');
    cone.addColorStop(0.65, 'rgba(255, 224, 130, 0.14)');
    cone.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = cone;
    ctx.fillRect(ix - 96, iy - 96, 192, 192);
    ctx.restore();

    // Crisp brass inspection magnifier rim + handle
    ctx.save();
    ctx.strokeStyle = WARM_OUTLINE.primary;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ix + 18, iy + 18);
    ctx.lineTo(ix + 34, iy + 34);
    ctx.stroke();
    ctx.strokeStyle = '#8C5128';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ix + 18, iy + 18);
    ctx.lineTo(ix + 34, iy + 34);
    ctx.stroke();

    ctx.strokeStyle = WARM_OUTLINE.primary;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(ix, iy, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(ix, iy, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillRect(ix - 13, iy - 13, 6, 3);
    ctx.restore();
  }

  // ============================================================
  // MAIN 60 FPS RENDER & ANIMATION LOOP
  // ============================================================

  function tick(ts) {
    if (ended) return;
    const rawDt = lastTs ? Math.min(0.06, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    const simDt = feel.step(rawDt);
    elapsed += simDt;

    for (const it of items) {
      if (it.wrongFlashT > 0) it.wrongFlashT = Math.max(0, it.wrongFlashT - rawDt);
      if (it.stampT > 0 && it.stampKind === 'lulus') {
        it.stampT = Math.max(0, it.stampT - rawDt * 1.25);
      }
    }

    const criticalIntensity = timeLeft <= cfg.urgentSec ? 1 - Math.max(0, timeLeft) / Math.max(1, cfg.urgentSec) : 0;

    scene.render(elapsed, {
      feel,
      atmosphere: {
        godRays: true,
        dust: true,
        lanterns: [
          { x: 210, y: 24, r: 120, color: 'rgba(255, 224, 150, 0.25)', phase: 0 },
          { x: 610, y: 24, r: 120, color: 'rgba(255, 224, 150, 0.25)', phase: 1.4 }
        ],
        criticalIntensity
      },
      drawBg: (ctx, W, H, cache) => {
        const optBg = getArtImage('mg_bg_bpom_kitchen_rack');
        if (optBg) {
          ctx.drawImage(optBg, 0, 0, W, H);
          return;
        }
        const cached = cache.getOrBake('bpom_kitchen_rack_bg', W, H, (octx, ow, oh) => {
          drawKopitiamTilesTexture(octx, 0, 0, ow, oh, {
            tileSize: 28,
            tileA: '#E9D9BA',
            tileB: '#2A6F58',
            accent: '#D4BE94',
            grout: '#4A2B18'
          });
          // Soft dark tint over wall tiles so shelf items pop with high contrast
          octx.fillStyle = 'rgba(34, 21, 14, 0.56)';
          octx.fillRect(0, 0, ow, oh);

          // 3 horizontal teak kitchen shelf ledges & dithered under-shelf shadows
          for (let r = 0; r < ROWS; r++) {
            const shelfBottomY = SHELF_START_Y + r * (SLOT_H + SLOT_GAP_Y) + SLOT_H - 18;
            drawWoodGrainTexture(octx, 20, shelfBottomY, ow - 40, 22, {
              base: '#7A4A28',
              dark: '#4A2B18',
              light: '#A86E3E',
              plankH: 22
            });
            octx.fillStyle = WARM_OUTLINE.primary;
            octx.fillRect(20, shelfBottomY, ow - 40, 2);
            octx.fillRect(20, shelfBottomY + 20, ow - 40, 2);
            drawOrderedDither(octx, 24, shelfBottomY + 22, ow - 48, 10, WARM_OUTLINE.primary, 0.42, 2);
          }
        });
        if (cached) ctx.drawImage(cached, 0, 0);
      },
      drawEntities: (ctx, W, H, t) => {
        // Wall Hygiene Certificate Grade Plaque at top-center
        const g = getHygieneGrade(cleaned);
        const gSq = feel.sampleSquash('grade_board');
        ctx.save();
        ctx.translate(W / 2, 27);
        ctx.scale(gSq.sx, gSq.sy);
        drawWarmPixelFrame(ctx, -182, -19, 364, 36, { fill: '#2B1B12', bevel: g.color, shadow: true });
        ctx.fillStyle = '#F6ECD4';
        ctx.font = '800 12px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`SERTIFIKAT DAPUR: NILAI ${g.grade}  •  TEMUAN ${cleaned}/${totalBad}`, 0, 4);
        ctx.restore();

        // Draw all 12 items resting physically on the 3 shelves
        items.forEach((it, idx) => {
          const sr = slotRect(idx);
          const sq = feel.sampleSquash(`slot_${idx}`);
          const cx = sr.x + sr.w / 2;
          const cy = sr.y + sr.h / 2;
          const isFocused = hoverIdx === idx || (!mouse.inside && cursorIdx === idx);

          ctx.save();
          ctx.translate(snapPx(cx), snapPx(cy));
          ctx.scale(sq.sx, sq.sy);
          ctx.translate(-snapPx(sr.w / 2), -snapPx(sr.h / 2));

          // Recessed shelf niche backdrop
          ctx.fillStyle = it.cleaned
            ? 'rgba(30, 88, 66, 0.72)'
            : it.wrongFlashT > 0
              ? 'rgba(153, 27, 27, 0.72)'
              : isFocused
                ? 'rgba(74, 43, 24, 0.88)'
                : 'rgba(34, 21, 14, 0.72)';
          ctx.fillRect(0, 0, sr.w, sr.h - 14);
          ctx.strokeStyle = it.cleaned
            ? '#52B788'
            : it.wrongFlashT > 0
              ? '#EF4444'
              : isFocused
                ? '#FFD166'
                : 'rgba(168, 110, 62, 0.45)';
          ctx.lineWidth = isFocused ? 2.5 : 1.5;
          ctx.strokeRect(1, 1, sr.w - 2, sr.h - 16);

          // Tiny shelf tag sticker at top-right
          ctx.fillStyle = '#2A1A14';
          ctx.fillRect(sr.w - 64, 4, 60, 15);
          ctx.fillStyle = it.cleaned ? '#8BF5CB' : '#E8D5AE';
          ctx.font = '700 9.5px "JetBrains Mono", Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(it.cleaned ? 'BERSIH' : it.tag, sr.w - 34, 15);

          // Main item pixel sprite resting on wooden ledge
          drawItemPixelSprite(ctx, it, sr.w / 2, sr.h / 2 - 14, t);

          // Crisp wood shelf nameplate strip below item
          ctx.fillStyle = '#24140B';
          ctx.fillRect(6, sr.h - 22, sr.w - 12, 20);
          ctx.strokeStyle = isFocused ? '#FFD166' : '#A86E3E';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(6, sr.h - 22, sr.w - 12, 20);
          ctx.fillStyle = it.cleaned ? '#8BF5CB' : '#FFF5DE';
          ctx.font = '700 11px "Space Grotesk", "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(it.cleaned ? 'DIBERSIHKAN' : it.name, sr.w / 2, sr.h - 8);

          // Bouncing TARIK / LULUS stamp imprint
          if (it.stampKind && (it.cleaned || it.stampT > 0)) {
            ctx.save();
            ctx.globalAlpha = it.cleaned ? 0.94 : Math.min(1, it.stampT * 1.4);
            ctx.translate(sr.w / 2, sr.h / 2 - 12);
            ctx.rotate(it.stampKind === 'tarik' ? -0.14 : 0.14);
            const isTarik = it.stampKind === 'tarik';
            ctx.fillStyle = isTarik ? 'rgba(30, 107, 82, 0.94)' : 'rgba(185, 28, 28, 0.94)';
            ctx.fillRect(-44, -12, 88, 24);
            ctx.strokeStyle = isTarik ? '#A7F3D0' : '#FECACA';
            ctx.lineWidth = 2;
            ctx.strokeRect(-42, -10, 84, 20);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '800 11.5px "JetBrains Mono", Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(isTarik ? 'TARIK!' : 'LULUS!', 0, 4);
            ctx.restore();
          }

          ctx.restore();
        });
      },
      drawFg: (ctx, W, H) => {
        if (mouse.inside && !finishing) {
          drawInspectorFlashlight(ctx, mouse.x, mouse.y);
        }
        if (combo >= 2) {
          drawDiegeticComboMeter(ctx, W - 82, 27, combo);
        }
      }
    });

    rafId = requestAnimationFrame(tick);
  }

  const timerInt = setInterval(() => {
    if (ended || finishing) return;
    timeLeft--;
    if (timerEl) {
      timerEl.textContent = `${timeLeft}s`;
      if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
    }
    updateMinigameTimerBar(root, 'mge2-tbar', timeLeft, maxDuration, cfg.urgentSec);
    if (timeLeft <= 0) {
      finishing = true;
      clearInterval(timerInt);
      sfx.mgBuzz();
      feel.triggerDirectionalShake(10, 4, 0.28);
      triggerStageShake(stageEl, 'hard');
      showMinigameOutcomeBanner(stageEl, false, 'WAKTU SIDAK HABIS!', `Masih tersisa ${totalBad - cleaned} pelanggaran kotor.`);
      finishTimeout = setTimeout(() => endGame(false), 620);
    }
  }, 1000);

  function endGame(won) {
    if (ended) return;
    ended = true;
    clearInterval(timerInt);
    clearTimeout(finishTimeout);
    cancelAnimationFrame(rafId);
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('keydown', onKeyDown);
    }
    finish(won, { headline: won ? 'Dapur Lolos Sidak dengan Nilai A+!' : 'Kena Denda Sidak Dinas Kesehatan!' });
  }

  updateMinigameTimerBar(root, 'mge2-tbar', timeLeft, maxDuration, cfg.urgentSec);
  rafId = requestAnimationFrame(tick);
}
