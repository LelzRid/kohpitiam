// ENDLESS HARDCORE MINIGAME 5: ANTREAN VIRAL TIKTOK — 3-Layer Bustling Kopitiam, Camera Flashes & Live Wave Canvas

import { MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import { drawAnimeSparkleStar } from '../../render/animeFx.js';
import { getArtImage, getIngredientIconUrl } from '../../render/pixelArtAtlas.js';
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
  spawnMinigameFloatPop,
  triggerStageShake,
  updateMinigameComboMeter,
  updateMinigameTimerBar
} from './shared.js';

const STAGE_W = 820;
const STAGE_H = 430;

// 5 Interactive Ingredient Stations along the bottom counter edge of Canvas
function stationRect(i) {
  const gap = 12;
  const w = 144;
  const h = 88;
  const totalW = 5 * w + 4 * gap;
  const startX = snapPx((STAGE_W - totalW) / 2);
  return { x: startX + i * (w + gap), y: 326, w, h };
}

const LIVE_COMMENTS = [
  'ENAK PARAH!!',
  'AUTO ANTRE!',
  'KOPI LEGENDA!',
  'GAS OTW!!',
  'VIRAL FYP!',
  'MANTAP KOKOH!',
  'SPLASHH!!'
];

export function runEndlessFlashViral(root, state, finish) {
  const cfg = MINIGAME_BALANCE.endless_flash_viral;
  const maxDuration = cfg.durationSec;

  const ingList = [
    { key: 'kopi', atlasId: 'kopi', name: 'Kopi', shortcut: '1', col: '#6B3F24' },
    { key: 'susu', atlasId: 'susu', name: 'Susu', shortcut: '2', col: '#F4E7CB' },
    { key: 'es', atlasId: 'esgula', name: 'Es Batu', shortcut: '3', col: '#9BD4F5' },
    { key: 'roti', atlasId: 'roti', name: 'Roti', shortcut: '4', col: '#E09F4B' },
    { key: 'telur', atlasId: 'telur', name: 'Telur', shortcut: '5', col: '#F5B841' }
  ];
  const ingMap = Object.fromEntries(ingList.map((it) => [it.key, it]));

  const recipes = [
    { title: 'Es Kopi Susu Viral', kind: 'drink', seq: ['kopi', 'susu', 'es'] },
    { title: 'Kopi Saring Klasik', kind: 'drink', seq: ['kopi', 'susu', 'kopi'] },
    { title: 'Paket Roti Telur', kind: 'food', seq: ['roti', 'telur', 'kopi'] },
    { title: 'Es Susu Creamy', kind: 'drink', seq: ['susu', 'es', 'susu'] },
    { title: 'Toast Double Telur', kind: 'food', seq: ['roti', 'telur', 'telur'] }
  ];

  // Preload 32-bit data-URI ingredient icons for crisp canvas rendering
  const atlasImgs = {};
  if (typeof Image !== 'undefined') {
    for (const item of ingList) {
      const url = getIngredientIconUrl(item.atlasId);
      if (url) {
        const im = new Image();
        im.src = url;
        atlasImgs[item.key] = im;
      }
    }
  }

  const targetOrders = cfg.targetOrders;
  let doneOrders = 0;
  let viewersK = 4.2;
  let curOrder = recipes[0];
  let stepIdx = 0;
  let combo = 0;
  let timeLeft = maxDuration;
  let ended = false;
  let finishing = false;
  let finishTimeout = 0;
  let rafId = 0;
  let lastTs = 0;
  let elapsed = 0;

  let hoverIdx = -1;
  let focusIdx = 0;
  let crowdPanicT = 0;
  let viralAuraT = 0;
  let flashOverlay = 0; // Brief crisp anime camera flash!
  const cameraFlares = []; // { x, y, life, maxLife }
  const liveBubbles = [];  // Flying comments & pixel likes with squash-and-stretch!

  // Packed crowd of pixel customers turning excitedly/panicked behind the counter!
  const crowd = Array.from({ length: 11 }, (_, i) => ({
    x: 48 + i * 72 + (i % 2) * 8,
    y: 118 + (i % 3) * 8,
    shirt: ['#E85D5D', '#4EA8DE', '#52B788', '#F2A65A', '#D94E8A', '#F5B841'][i % 6],
    hair: ['#2A1A14', '#4A2B18', '#1D1D2E'][i % 3],
    hasPhone: i % 2 === 0,
    phase: i * 0.9,
    lookDir: i < 5 ? 1 : -1
  }));

  function spawnLiveWave(burst = 3, isHype = true) {
    for (let i = 0; i < burst; i++) {
      liveBubbles.push({
        x: (isHype ? 540 : 620) + Math.random() * 240,
        y: 300 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 32,
        vy: -56 - Math.random() * 44,
        text: isHype ? LIVE_COMMENTS[Math.floor(Math.random() * LIVE_COMMENTS.length)] : 'WADUH?!',
        isHeart: isHype && i % 2 === 1,
        col: isHype ? (i % 2 === 0 ? '#FFD166' : '#FF7EB6') : '#FF9C9C',
        age: 0,
        life: 1.15 + Math.random() * 0.45
      });
    }
  }

  function triggerCameraFlash(burstCount = 2, intensity = 0.34) {
    flashOverlay = Math.max(flashOverlay, intensity);
    for (let i = 0; i < burstCount; i++) {
      const c = crowd[Math.floor(Math.random() * crowd.length)];
      cameraFlares.push({
        x: c.x + (c.lookDir > 0 ? 10 : -10),
        y: c.y - 26,
        life: 0.24,
        maxLife: 0.24
      });
    }
  }

  root.innerHTML = `
    <div class="mg-stage-shell mg-pixel-shell" id="mge5-stage">
      <div class="mg-header">
        <div>
          <span class="pixel-badge gold">KRISIS ENDLESS • VIRAL LIVE STREAM</span>
          <h2 style="margin-top:6px;display:flex;align-items:center;gap:8px;">
            ${renderMinigamePixelIcon('camera', '', 22)} Rakit ${targetOrders} Pesanan Viral Tanpa Salah!
          </h2>
        </div>
        <div class="mg-hud-right">
          ${renderMinigameComboMeter('mge5-combo')}
          <span id="mge5-viewers" class="pixel-badge danger">LIVE 4.2K</span>
          <span id="mge5-done" class="pixel-badge gold">SELESAI: 0 / ${targetOrders}</span>
          <div id="mge5-timer" class="mg-timer">${timeLeft}s</div>
        </div>
      </div>
      ${renderMinigameTimerBar('mge5-tbar', 'gold')}

      <div class="mg-canvas-frame">
        <canvas id="mge5-canvas" class="mg-canvas mg-stage-canvas" width="${STAGE_W}" height="${STAGE_H}"></canvas>
      </div>

      <div class="mg-stage-footer">
        ${renderMinigamePixelIcon('star', '', 20)}
        <div id="mge5-feedback" class="mg-footer-msg">
          Klik wadah bahan di meja sesuai urutan bon (atau tekan <strong>1-5</strong>). Salah urutan memotong <strong>-${cfg.wrongStepTimePenaltySec} detik</strong>!
        </div>
        <div class="mg-key-hints mono">[1-5] PILIH BAHAN • SALAH -${cfg.wrongStepTimePenaltySec}s</div>
      </div>
    </div>
  `;

  const stageEl = root.querySelector('#mge5-stage');
  const canvas = root.querySelector('#mge5-canvas');
  const viewersEl = root.querySelector('#mge5-viewers');
  const doneEl = root.querySelector('#mge5-done');
  const timerEl = root.querySelector('#mge5-timer');
  const feedbackEl = root.querySelector('#mge5-feedback');

  const scene = createThreeLayerScene(canvas, STAGE_W, STAGE_H, 'golden');
  const feel = createGameFeelEngine();

  function syncHud() {
    if (doneEl) doneEl.textContent = `SELESAI: ${doneOrders} / ${targetOrders}`;
    if (viewersEl) viewersEl.textContent = `LIVE ${viewersK.toFixed(1)}K`;
  }

  function pickNext() {
    const candidates = recipes.filter((r) => r !== curOrder);
    curOrder = candidates[Math.floor(Math.random() * candidates.length)] || recipes[0];
    stepIdx = 0;
    syncHud();
  }

  function handleIngredientPick(k) {
    if (ended || finishing) return;
    const stIdx = ingList.findIndex((it) => it.key === k);
    if (stIdx < 0) return;
    const sr = stationRect(stIdx);
    const sx = sr.x + sr.w / 2;
    const sy = sr.y + sr.h / 2;

    if (k === curOrder.seq[stepIdx]) {
      const executePick = () => {
        if (ended || finishing) return;
        if (k !== curOrder.seq[stepIdx]) return;
        stepIdx++;
        combo++;
        viralAuraT = 0.65;
        updateMinigameComboMeter(root, 'mge5-combo', combo);
        sfx.click();
        sfx.mgCombo(combo);
        feel.triggerHitstop(45);
        feel.triggerSquash(`ing_${stIdx}`, 1.24, 0.78, 0.22);
        feel.triggerSquash('tray', 1.14, 0.88, 0.22);
        feel.spawnParticles(248, 224, 'good', 10);
        feel.spawnFloatNumber(sx, sr.y - 8, `${ingMap[k].name.toUpperCase()}!`, '#8BF5CB', { size: 13 });
        spawnLiveWave(2, true);
        triggerCameraFlash(1, 0.2);

        if (stepIdx >= curOrder.seq.length) {
          doneOrders++;
          viewersK += 2.4;
          viralAuraT = 1.2;
          sfx.serve(combo);
          sfx.mgWhoosh(1);
          feel.triggerHitstop(70);
          feel.triggerDirectionalShake(0, 6, 0.2);
          feel.triggerSquash('tray', 1.28, 0.76, 0.28);
          feel.spawnParticles(248, 210, 'spark', 22);
          feel.spawnFloatNumber(248, 174, `ORDER #${doneOrders} +2.4K LIVE!`, '#FFF1C9', { size: 15 });
          triggerCameraFlash(3, 0.4);
          spawnLiveWave(5, true);
          spawnMinigameFloatPop(stageEl, `ORDER #${doneOrders} SIAP! +2.4K LIVE`, 'good');
          if (feedbackEl) {
            feedbackEl.innerHTML = `<strong class="text-good">Pesanan ${curOrder.title} tersaji kilat! Penonton live membludak!</strong>`;
          }
          syncHud();
          if (doneOrders >= targetOrders) {
            finishing = true;
            clearInterval(timerInt);
            sfx.mgSuccess(2);
            showMinigameOutcomeBanner(stageEl, true, `${targetOrders}/${targetOrders} PESANAN VIRAL SUKSES!`, 'Kedai Hok Seng trending #1 di kota!');
            finishTimeout = setTimeout(() => endGame(true), 740);
          } else {
            pickNext();
          }
        } else {
          if (feedbackEl) {
            feedbackEl.innerHTML = `<strong class="text-good">Tepat!</strong> Lanjut masukkan <strong>${ingMap[curOrder.seq[stepIdx]].name}</strong>!`;
          }
          syncHud();
        }
      };
      feel.triggerSquash(`ing_${stIdx}`, 0.9, 1.12, 0.1);
      feel.scheduleAnticipation(35, executePick);
      if (typeof window === 'undefined' || !window.requestAnimationFrame) executePick();
    } else {
      combo = 0;
      stepIdx = 0;
      crowdPanicT = 0.85;
      updateMinigameComboMeter(root, 'mge5-combo', combo);
      timeLeft = Math.max(cfg.minTimeAfterPenaltySec, timeLeft - cfg.wrongStepTimePenaltySec);
      if (timerEl) {
        timerEl.textContent = `${timeLeft}s`;
        if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
      }
      updateMinigameTimerBar(root, 'mge5-tbar', timeLeft, maxDuration, cfg.urgentSec);
      sfx.mgBuzz();
      feel.triggerDirectionalShake(9, 3, 0.24);
      feel.triggerSquash(`ing_${stIdx}`, 1.24, 0.78, 0.24);
      feel.spawnParticles(sx, sy - 10, 'bad', 12);
      feel.spawnFloatNumber(sx, sr.y - 10, `SALAH! -${cfg.wrongStepTimePenaltySec}s`, '#FFB0B0', { size: 14 });
      spawnLiveWave(2, false);
      triggerStageShake(stageEl, 'hard');
      spawnMinigameFloatPop(stageEl, `SALAH URUTAN! -${cfg.wrongStepTimePenaltySec}s`, 'bad');
      if (feedbackEl) {
        feedbackEl.innerHTML = `<strong class="text-danger">Salah bahan! Urutan ulang dari langkah 1 & waktu -${cfg.wrongStepTimePenaltySec} detik!</strong>`;
      }
      syncHud();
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

  function findStationAt(mx, my) {
    for (let i = 0; i < ingList.length; i++) {
      const sr = stationRect(i);
      if (mx >= sr.x && mx <= sr.x + sr.w && my >= sr.y && my <= sr.y + sr.h) return i;
    }
    return -1;
  }

  if (canvas) {
    canvas.onpointermove = (e) => {
      const pt = getLogicalPoint(e);
      if (!pt) return;
      hoverIdx = findStationAt(pt.x, pt.y);
      if (hoverIdx >= 0) focusIdx = hoverIdx;
    };
    canvas.onpointerleave = () => {
      hoverIdx = -1;
    };
    canvas.onpointerdown = (e) => {
      if (ended || finishing) return;
      const pt = getLogicalPoint(e);
      if (!pt) return;
      const idx = findStationAt(pt.x, pt.y);
      if (idx >= 0) handleIngredientPick(ingList[idx].key);
    };
    // Deterministic test hooks
    canvas._viralPick = handleIngredientPick;
    canvas._viralGetOrder = () => curOrder;
    canvas._viralGetDone = () => doneOrders;
  }

  const onKey = (e) => {
    if (ended || finishing) return;
    const match = ingList.find((it) => it.shortcut === e.key);
    if (match) {
      e.preventDefault();
      handleIngredientPick(match.key);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusIdx = (focusIdx + 1) % ingList.length;
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusIdx = (focusIdx + ingList.length - 1) % ingList.length;
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      handleIngredientPick(ingList[focusIdx].key);
    }
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKey);
  }

  // ============================================================
  // PIXEL-ART PACKED CROWD, SERVING TRAY, RECIPE TICKET & FLASHES
  // ============================================================

  function drawPackedCrowd(ctx, t) {
    const isPanicked = crowdPanicT > 0;
    for (const c of crowd) {
      // Excited or panicked head-turning & energetic bouncing!
      const bob = snapPx(Math.abs(Math.sin(t * (isPanicked ? 14 : 6.5) + c.phase)) * (isPanicked ? 5 : 3));
      const turnX = snapPx(Math.sin(t * (isPanicked ? 10 : 2.8) + c.phase) * 2.5);
      const cx = snapPx(c.x);
      const cy = snapPx(c.y - bob);

      // Character silhouette & pixel torso
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(cx - 14, cy - 26, 28, 44);
      // Shirt
      ctx.fillStyle = c.shirt;
      ctx.fillRect(cx - 12, cy - 6, 24, 22);
      // Head turning left/right toward the viral serving tray!
      ctx.fillStyle = '#F2C6A0';
      ctx.fillRect(cx - 9 + turnX, cy - 24, 18, 17);
      ctx.fillStyle = c.hair;
      ctx.fillRect(cx - 10 + turnX, cy - 26, 20, 7);
      // Expressive pixel eyes shifting with turnX
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(cx - 4 + turnX * 1.4, cy - 16, 2, 3);
      ctx.fillRect(cx + 3 + turnX * 1.4, cy - 16, 2, 3);

      // Raised smartphone filming livestream!
      if (c.hasPhone) {
        const px = cx + (c.lookDir > 0 ? 11 : -19);
        const py = cy - 30 + snapPx(Math.sin(t * 7 + c.phase) * 2);
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(px, py, 9, 14);
        ctx.fillStyle = '#9BD4F5';
        ctx.fillRect(px + 2, py + 2, 5, 10);
      }

      // Tiny panic exclamation or hype star above crowd heads
      if (isPanicked && (Math.floor(c.phase * 10) % 2 === 0)) {
        ctx.fillStyle = '#FF9C9C';
        ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('?!', cx, cy - 31);
      }
    }
  }

  function drawServingTrayAndOrder(ctx, t) {
    // 1. LIVE REC Badge top-left
    const blink = Math.sin(t * 7) > -0.2;
    drawWarmPixelFrame(ctx, 18, 14, 172, 32, { fill: '#221015', border: '#8C2323', bevel: '#EF4444', shadow: false });
    ctx.fillStyle = blink ? '#EF4444' : '#7F1D1D';
    ctx.fillRect(30, 26, 8, 8);
    ctx.fillStyle = '#FFF5F5';
    ctx.font = '800 11.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`REC • ${viewersK.toFixed(1)}K LIVE`, 46, 34);

    // 2. Left-Center Teak Peranakan Serving Tray + Star Aura!
    const trayCx = 248;
    const trayCy = 236;
    const sq = feel.sampleSquash('tray');

    // Orbiting Viral Star Aura around serving tray!
    const auraStrength = 0.45 + Math.min(0.55, viralAuraT * 0.7);
    ctx.save();
    ctx.globalAlpha = auraStrength;
    for (let i = 0; i < 4; i++) {
      const a = t * 2.4 + (i * Math.PI) / 2;
      const sx = trayCx + Math.cos(a) * 116;
      const sy = trayCy - 18 + Math.sin(a) * 44;
      drawAnimeSparkleStar(ctx, sx, sy, 6 + Math.abs(Math.sin(t * 6 + i)) * 5, '#FFF1C9', '#F5B841');
    }
    ctx.restore();

    ctx.save();
    ctx.translate(trayCx, trayCy);
    ctx.scale(sq.sx, sq.sy);

    drawContactShadow(ctx, 0, 44, 134, 14, 'golden');
    drawWarmPixelFrame(ctx, -138, 18, 276, 34, { fill: '#6B3F24', border: '#4A2B18', bevel: '#D9A441', shadow: false });

    const doneSteps = curOrder.seq.slice(0, stepIdx);
    const hasDrink = curOrder.kind === 'drink' || doneSteps.includes('kopi') || doneSteps.includes('susu') || doneSteps.includes('es');
    const hasFood = curOrder.kind === 'food' || doneSteps.includes('roti') || doneSteps.includes('telur');
    const cupX = hasFood ? 54 : 0;
    const plateX = hasDrink ? -54 : 0;

    if (hasDrink) {
      // Clear kopitiam glass cup filling layer by layer
      ctx.fillStyle = 'rgba(248, 250, 252, 0.16)';
      ctx.strokeStyle = '#FFF8E4';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cupX - 30, -56);
      ctx.lineTo(cupX + 30, -56);
      ctx.lineTo(cupX + 22, 22);
      ctx.lineTo(cupX - 22, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      let ly = 19;
      for (const k of doneSteps) {
        if (k === 'kopi') {
          ctx.fillStyle = '#5C2D16';
          ctx.fillRect(cupX - 21, ly - 24, 42, 24);
          ly -= 23;
        } else if (k === 'susu') {
          ctx.fillStyle = '#F8F0DC';
          ctx.fillRect(cupX - 23, ly - 23, 46, 23);
          ly -= 22;
        } else if (k === 'es') {
          ctx.fillStyle = '#BAE6FD';
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 1.6;
          for (const ox of [-12, 2]) {
            ctx.fillRect(cupX + ox, Math.max(-50, ly - 16), 12, 12);
            ctx.strokeRect(cupX + ox, Math.max(-50, ly - 16), 12, 12);
          }
          ly -= 15;
        }
      }
    }

    if (hasFood) {
      // Peranakan porcelain plate with toast & soft egg layers
      ctx.fillStyle = '#FFFDF6';
      ctx.strokeStyle = '#2E7D63';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(plateX, 18, 52, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      let sy = 12;
      for (const k of doneSteps) {
        if (k === 'roti') {
          ctx.fillStyle = '#D99B4B';
          ctx.strokeStyle = WARM_OUTLINE.primary;
          ctx.lineWidth = 2;
          ctx.fillRect(plateX - 32, sy - 16, 64, 16);
          ctx.strokeRect(plateX - 32, sy - 16, 64, 16);
          sy -= 15;
        } else if (k === 'telur') {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(plateX, sy - 6, 24, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(plateX, sy - 7, 8, 0, Math.PI * 2);
          ctx.fill();
          sy -= 12;
        }
      }
    }
    ctx.restore();

    // 3. Right-Center Kitchen Order Ticket (x=456..796, y=156..308)
    drawContactShadow(ctx, 626, 312, 168, 8, 'golden');
    drawWarmPixelFrame(ctx, 456, 156, 340, 152, { fill: '#F4E7CB', border: '#4A2B18', bevel: '#D9A441', shadow: false });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#7A2E1B';
    ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`BON PESANAN VIRAL #${Math.min(targetOrders, doneOrders + 1)} • STEP ${stepIdx}/${curOrder.seq.length}`, 626, 178);
    ctx.fillStyle = '#24140B';
    ctx.font = '800 16px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText(curOrder.title, 626, 200);

    // 3 Sequential Recipe Step Cards inside the Kitchen Ticket
    curOrder.seq.forEach((k, i) => {
      const done = i < stepIdx;
      const active = i === stepIdx;
      const ing = ingMap[k];
      const bx = 474 + i * 104;
      const by = 212;
      const bw = 96;
      const bh = 84;
      const bob = active ? snapPx(Math.sin(t * 10) * 3) : 0;

      ctx.fillStyle = done ? '#DCFCE7' : active ? '#FFF9DB' : '#E8D5AE';
      ctx.fillRect(bx, by + bob, bw, bh);
      ctx.strokeStyle = done ? '#2E8B6A' : active ? '#D9A441' : '#8C5834';
      ctx.lineWidth = active ? 2.5 : 1.6;
      ctx.strokeRect(bx, by + bob, bw, bh);

      if (done) {
        drawMinigamePixelIcon(ctx, 'stamp_ok', bx + bw / 2, by + 34 + bob, 26);
      } else {
        const img = atlasImgs[k];
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, bx + bw / 2 - 20, by + 12 + bob, 40, 40);
        } else {
          ctx.fillStyle = ing.col;
          ctx.fillRect(bx + bw / 2 - 14, by + 18 + bob, 28, 28);
        }
      }

      ctx.fillStyle = done ? '#166534' : '#24140B';
      ctx.font = '800 11px "Space Grotesk", "Segoe UI", sans-serif';
      ctx.fillText(`${i + 1}. ${ing.name}`, bx + bw / 2, by + 68 + bob);
      ctx.fillStyle = '#7A4A28';
      ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`[${ing.shortcut}]`, bx + bw / 2, by + 80 + bob);
    });
  }

  function drawIngredientStations(ctx) {
    ingList.forEach((item, i) => {
      const sr = stationRect(i);
      const sq = feel.sampleSquash(`ing_${i}`);
      const isHov = hoverIdx === i || focusIdx === i;
      const cx = sr.x + sr.w / 2;
      const cy = sr.y + sr.h / 2;

      ctx.save();
      ctx.translate(snapPx(cx), snapPx(cy));
      ctx.scale(sq.sx, sq.sy);
      ctx.translate(-snapPx(sr.w / 2), -snapPx(sr.h / 2));

      drawWarmPixelFrame(ctx, 0, 0, sr.w, sr.h, {
        fill: isHov ? '#4A2E1B' : '#321E14',
        border: '#4A2B18',
        bevel: isHov ? '#FFD166' : '#A86E3E',
        shadow: true
      });

      const img = atlasImgs[item.key];
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, sr.w / 2 - 21, 8, 42, 42);
      } else {
        ctx.fillStyle = item.col;
        ctx.fillRect(sr.w / 2 - 16, 12, 32, 32);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFF5DE';
      ctx.font = '800 12.5px "Space Grotesk", "Segoe UI", sans-serif';
      ctx.fillText(item.name, sr.w / 2, 65);
      ctx.fillStyle = '#FFD166';
      ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`[${item.shortcut}]`, sr.w / 2, 80);
      ctx.restore();
    });
  }

  function drawLiveBubblesAndFlashes(ctx, W, H) {
    // 1. Flying Live Comments & Pixel Hearts with Squash-and-Stretch!
    for (const b of liveBubbles) {
      const ageP = Math.min(1, b.age / 0.25);
      const decay = Math.exp(-ageP * 4.5) * Math.cos(ageP * Math.PI * 2);
      const sx = 1 + 0.28 * decay;
      const sy = 1 - 0.22 * decay;
      const alpha = Math.max(0, Math.min(1, b.life / 0.4));

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(snapPx(b.x), snapPx(b.y));
      ctx.scale(sx, sy);

      if (b.isHeart) {
        drawMinigamePixelIcon(ctx, 'heart', 0, 0, 20);
      } else {
        ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
        const tw = Math.round(ctx.measureText(b.text).width + 16);
        ctx.fillStyle = 'rgba(28, 14, 22, 0.92)';
        ctx.fillRect(-tw / 2, -11, tw, 22);
        ctx.strokeStyle = b.col;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-tw / 2, -11, tw, 22);
        ctx.fillStyle = b.col;
        ctx.textAlign = 'center';
        ctx.fillText(b.text, 0, 4);
      }
      ctx.restore();
    }

    // 2. Foreground Anime Camera Lens Flashes!
    for (const fl of cameraFlares) {
      const p = fl.life / fl.maxLife;
      drawAnimeSparkleStar(ctx, fl.x, fl.y, 12 + p * 26, '#FFFFFF', '#FFF1C9');
    }

    if (flashOverlay > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = `rgba(255, 250, 236, ${Math.min(0.42, flashOverlay).toFixed(3)})`;
      ctx.fillRect(0, 0, W, 175);
      ctx.restore();
    }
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

    if (crowdPanicT > 0) crowdPanicT = Math.max(0, crowdPanicT - rawDt);
    if (viralAuraT > 0) viralAuraT = Math.max(0, viralAuraT - rawDt);
    if (flashOverlay > 0) flashOverlay = Math.max(0, flashOverlay - rawDt * 3.2);

    // Periodic lively ambient camera flashes & chat comments from bustling crowd!
    if (Math.random() < simDt * 1.4 && !finishing) {
      triggerCameraFlash(1, 0.16);
    }
    if (Math.random() < simDt * 1.9 && !finishing) {
      spawnLiveWave(1, true);
    }

    for (let i = cameraFlares.length - 1; i >= 0; i--) {
      cameraFlares[i].life -= rawDt;
      if (cameraFlares[i].life <= 0) cameraFlares.splice(i, 1);
    }
    for (let i = liveBubbles.length - 1; i >= 0; i--) {
      const b = liveBubbles[i];
      b.age += rawDt;
      b.life -= rawDt;
      b.x += b.vx * rawDt;
      b.y += b.vy * rawDt;
      if (b.life <= 0) liveBubbles.splice(i, 1);
    }

    const criticalIntensity = timeLeft <= cfg.urgentSec ? 1 - Math.max(0, timeLeft) / Math.max(1, cfg.urgentSec) : 0;

    scene.render(elapsed, {
      feel,
      atmosphere: {
        dust: true,
        bokeh: true,
        lanterns: [
          { x: 180, y: 26, r: 96, color: 'rgba(255, 202, 92, 0.34)', phase: 0 },
          { x: 420, y: 26, r: 96, color: 'rgba(255, 202, 92, 0.34)', phase: 1.2 },
          { x: 660, y: 26, r: 96, color: 'rgba(255, 202, 92, 0.34)', phase: 2.4 }
        ],
        criticalIntensity
      },
      drawBg: (ctx, W, H, cache) => {
        const optBg = getArtImage('mg_bg_flash_viral_crowd');
        if (optBg) {
          ctx.drawImage(optBg, 0, 0, W, H);
          return;
        }
        const cached = cache.getOrBake('flash_viral_interior_bg', W, H, (octx, ow, oh) => {
          // Warm bustling kopitiam upper wall tiles
          drawKopitiamTilesTexture(octx, 0, 0, ow, 160, {
            tileSize: 28,
            tileA: '#E8D5AE',
            tileB: '#246E54',
            grout: '#4A2B18'
          });
          octx.fillStyle = 'rgba(38, 22, 16, 0.52)';
          octx.fillRect(0, 0, ow, 160);

          // Warm marble & teak serving counter surface
          drawWoodGrainTexture(octx, 0, 160, ow, oh - 160, {
            base: '#6B3F24',
            dark: '#422313',
            light: '#8E5835',
            plankH: 28
          });
          octx.fillStyle = WARM_OUTLINE.primary;
          octx.fillRect(0, 158, ow, 4);
          octx.fillStyle = '#D9A441';
          octx.fillRect(0, 162, ow, 2);
          drawOrderedDither(octx, 0, 164, ow, 14, WARM_OUTLINE.primary, 0.35, 2);
        });
        if (cached) ctx.drawImage(cached, 0, 0);
      },
      drawEntities: (ctx, W, H, t) => {
        drawPackedCrowd(ctx, t);
        drawServingTrayAndOrder(ctx, t);
        drawIngredientStations(ctx);
      },
      drawFg: (ctx, W, H) => {
        drawLiveBubblesAndFlashes(ctx, W, H);
        if (combo >= 2) {
          drawDiegeticComboMeter(ctx, W - 82, 26, combo);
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
    updateMinigameTimerBar(root, 'mge5-tbar', timeLeft, maxDuration, cfg.urgentSec);
    if (timeLeft <= 0) {
      finishing = true;
      clearInterval(timerInt);
      sfx.mgBuzz();
      feel.triggerDirectionalShake(10, 4, 0.28);
      triggerStageShake(stageEl, 'hard');
      showMinigameOutcomeBanner(stageEl, false, 'WAKTU ANTREAN VIRAL HABIS!', `Tersaji ${doneOrders}/${targetOrders} pesanan.`);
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
      window.removeEventListener('keydown', onKey);
    }
    finish(won, { headline: won ? `${targetOrders} Pesanan Viral Tersaji Sempurna! Kedai Trending!` : 'Antrean Viral Kacau & Review Negatif!' });
  }

  updateMinigameTimerBar(root, 'mge5-tbar', timeLeft, maxDuration, cfg.urgentSec);
  pickNext();
  rafId = requestAnimationFrame(tick);
}
