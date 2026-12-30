// ENDLESS HARDCORE MINIGAME 4: MATI LAMPU TOTAL — 3-Layer Dynamic Lighting, Metal MCB Panel & Generator Canvas

import { MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import { getArtImage } from '../../render/pixelArtAtlas.js';
import {
  createGameFeelEngine,
  createThreeLayerScene,
  drawContactShadow,
  drawDiegeticComboMeter,
  drawKopitiamTilesTexture,
  drawMinigamePixelIcon,
  drawOrderedDither,
  drawWarmPixelFrame,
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

// Interactive Canvas hitboxes
const MCB_BOX = { x: 266, y: 126, w: 332, h: 214 };
const CRANK_BTN = { x: 30, y: 298, w: 214, h: 102 };

function mcbSlotRect(i) {
  return {
    x: MCB_BOX.x + 16 + i * 50,
    y: MCB_BOX.y + 68,
    w: 44,
    h: 112
  };
}

export function runEndlessBlackout(root, state, finish) {
  const cfg = MINIGAME_BALANCE.endless_blackout;
  const maxDuration = cfg.durationSec;
  let power = cfg.initialPower;
  let displayPower = power;
  let timeLeft = maxDuration;
  let ended = false;
  let finishing = false;
  let finishTimeout = 0;
  let rafId = 0;
  let lastTs = 0;
  let elapsed = 0;
  let rotorAngle = 0;
  let combo = 0;

  const breakers = [true, false, true, false, true, false];
  const smokePuffs = [];
  let whiteFlash = 0; // Peaks to 1.0 when lights blast back on at 100%!
  let crankKick = 0;
  let hoverMcb = -1;
  let hoverCrank = false;
  let mouse = { x: MCB_BOX.x + 166, y: MCB_BOX.y + 120, inside: false };

  // Dedicated offscreen lighting mask for crisp flashlight/candle cutout (graceful fallback in Node)
  let lightMaskCanvas = null;
  let lightMaskCtx = null;
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    lightMaskCanvas = document.createElement('canvas');
    lightMaskCanvas.width = STAGE_W;
    lightMaskCanvas.height = STAGE_H;
    lightMaskCtx = lightMaskCanvas.getContext('2d');
  }

  root.innerHTML = `
    <div class="mg-stage-shell mg-pixel-shell" id="mge4-stage">
      <div class="mg-header">
        <div>
          <span class="pixel-badge danger">KRISIS ENDLESS • LISTRIK DAPUR PADAM</span>
          <h2 style="margin-top:6px;display:flex;align-items:center;gap:8px;">
            ${renderMinigamePixelIcon('bolt', '', 22)} Nyalakan Panel MCB & Pompa Genset ${cfg.targetPower}%!
          </h2>
        </div>
        <div class="mg-hud-right">
          ${renderMinigameComboMeter('mge4-combo')}
          <span id="mge4-pwr" class="pixel-badge gold">DAYA: ${power}%</span>
          <div id="mge4-timer" class="mg-timer">${timeLeft}s</div>
        </div>
      </div>
      ${renderMinigameTimerBar('mge4-tbar', 'gold')}

      <div class="mg-canvas-frame">
        <canvas id="mge4-canvas" class="mg-canvas mg-stage-canvas" width="${STAGE_W}" height="${STAGE_H}"></canvas>
      </div>

      <div class="mg-stage-footer">
        ${renderMinigamePixelIcon('bolt', '', 22)}
        <div id="mge4-msg" class="mg-footer-msg">
          1) Sorot senter & klik semua <strong>MCB MERAH (ANJLOK)</strong> agar HIJAU, lalu 2) pompa <strong>TUAS GENSET</strong> (atau <strong>SPASI</strong>) sampai ${cfg.targetPower}%!
        </div>
        <div class="mg-key-hints mono">[1-6] MCB • [SPASI] POMPA</div>
      </div>
    </div>
  `;

  const stageEl = root.querySelector('#mge4-stage');
  const canvas = root.querySelector('#mge4-canvas');
  const pwrEl = root.querySelector('#mge4-pwr');
  const timerEl = root.querySelector('#mge4-timer');
  const msgEl = root.querySelector('#mge4-msg');

  const scene = createThreeLayerScene(canvas, STAGE_W, STAGE_H, 'night');
  const feel = createGameFeelEngine();

  function spawnSmoke(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      smokePuffs.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 16,
        vy: -24 - Math.random() * 26,
        size: 6 + Math.random() * 6,
        life: 0.75 + Math.random() * 0.45
      });
    }
  }

  function updatePwrUi() {
    power = Math.max(0, Math.min(cfg.targetPower, Math.round(power)));
    if (pwrEl) pwrEl.textContent = `DAYA: ${power}%`;
    if (power >= cfg.targetPower && !finishing && !ended) {
      finishing = true;
      whiteFlash = 1.0;
      clearInterval(tripInt);
      clearInterval(timerInt);
      clearInterval(humInt);
      sfx.mgSuccess(2);
      sfx.mgWhoosh(1);
      feel.triggerHitstop(75);
      feel.triggerDirectionalShake(0, 6, 0.24);
      feel.spawnParticles(STAGE_W / 2, STAGE_H / 2 - 40, 'spark', 28);
      feel.spawnFloatNumber(STAGE_W / 2, 92, 'LISTRIK MENYALA!', '#FFFDF5', { size: 18 });
      if (msgEl) {
        msgEl.innerHTML = `<strong class="text-good">BYAR! Lampu dapur & freezer es kembali menyala terang 220V!</strong>`;
      }
      showMinigameOutcomeBanner(stageEl, true, `GENSET ${cfg.targetPower}% STABIL!`, 'Lampu kedai & freezer es menyala normal!');
      finishTimeout = setTimeout(() => endGame(true), 760);
    }
  }

  function flipBreaker(i) {
    if (ended || finishing || i < 0 || i >= breakers.length) return;
    if (breakers[i]) return;
    const sr = mcbSlotRect(i);
    const cx = sr.x + sr.w / 2;
    const cy = sr.y + sr.h / 2;

    breakers[i] = true;
    combo++;
    updateMinigameComboMeter(root, 'mge4-combo', combo);
    sfx.click();
    sfx.mgCombo(combo);
    feel.triggerSquash(`mcb_${i}`, 0.88, 1.18, 0.2);
    feel.spawnParticles(cx, cy - 12, 'electric', 10);
    feel.spawnFloatNumber(cx, sr.y - 6, `MCB #${i + 1} ON`, '#8BF5CB', { size: 12 });

    const trippedCount = breakers.filter((b) => !b).length;
    if (msgEl) {
      msgEl.innerHTML =
        trippedCount === 0
          ? `<strong class="text-good">Semua MCB HIJAU! Cepat pompa tuas genset [SPASI] sekarang!</strong>`
          : `MCB #${i + 1} menyala! Sisa <strong>${trippedCount} MCB merah</strong> masih anjlok.`;
    }
  }

  function triggerCrank() {
    if (ended || finishing) return;
    const allOn = breakers.every(Boolean);
    const cx = CRANK_BTN.x + CRANK_BTN.w / 2;
    const cy = CRANK_BTN.y + CRANK_BTN.h / 2;

    if (!allOn) {
      combo = 0;
      updateMinigameComboMeter(root, 'mge4-combo', combo);
      sfx.mgBuzz();
      feel.triggerDirectionalShake(9, 3, 0.24);
      feel.triggerSquash('crank_btn', 1.18, 0.82, 0.2);
      feel.spawnParticles(cx, cy - 12, 'bad', 12);
      spawnSmoke(136, 172, 6);
      feel.spawnFloatNumber(cx, CRANK_BTN.y - 8, 'MCB MASIH ANJLOK!', '#FFB0B0', { size: 13 });
      triggerStageShake(stageEl, 'hard');
      spawnMinigameFloatPop(stageEl, 'NAIKKAN MCB MERAH DULU!', 'bad');
      if (msgEl) {
        msgEl.innerHTML = `<strong class="text-danger">Genset tertahan! Naikkan dulu semua MCB MERAH yang anjlok!</strong>`;
      }
      return;
    }

    const executePump = () => {
      if (ended || finishing) return;
      power += cfg.crankGain;
      combo++;
      crankKick = 1;
      updateMinigameComboMeter(root, 'mge4-combo', combo);
      sfx.coin(combo);
      sfx.mgCombo(combo);
      feel.triggerHitstop(45);
      feel.triggerDirectionalShake(0, 5, 0.14);
      feel.triggerSquash('crank_btn', 1.2, 0.82, 0.2);
      feel.triggerSquash('flywheel', 1.12, 0.9, 0.18);
      feel.spawnParticles(136, 172, 'spark', 14);
      feel.spawnFloatNumber(136, 114, `+${cfg.crankGain}% DAYA!`, '#FFD166', { size: 14 });
      spawnMinigameFloatPop(stageEl, `+${cfg.crankGain}% DAYA!`, 'good');
      updatePwrUi();
    };

    feel.triggerSquash('crank_btn', 0.92, 1.12, 0.1);
    feel.scheduleAnticipation(35, executePump);
    if (typeof window === 'undefined' || !window.requestAnimationFrame) executePump();
  }

  function isInside(mx, my, rect) {
    return mx >= rect.x && mx <= rect.x + rect.w && my >= rect.y && my <= rect.y + rect.h;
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

  if (canvas) {
    canvas.onpointermove = (e) => {
      const pt = getLogicalPoint(e);
      if (!pt) return;
      mouse = { x: pt.x, y: pt.y, inside: true };
      hoverCrank = isInside(pt.x, pt.y, CRANK_BTN);
      hoverMcb = -1;
      for (let i = 0; i < breakers.length; i++) {
        if (isInside(pt.x, pt.y, mcbSlotRect(i))) {
          hoverMcb = i;
          break;
        }
      }
    };
    canvas.onpointerleave = () => {
      mouse.inside = false;
      hoverCrank = false;
      hoverMcb = -1;
    };
    canvas.onpointerdown = (e) => {
      if (ended || finishing) return;
      const pt = getLogicalPoint(e);
      if (!pt) return;
      mouse = { x: pt.x, y: pt.y, inside: true };
      if (isInside(pt.x, pt.y, CRANK_BTN)) {
        triggerCrank();
        return;
      }
      for (let i = 0; i < breakers.length; i++) {
        if (isInside(pt.x, pt.y, mcbSlotRect(i))) {
          flipBreaker(i);
          return;
        }
      }
    };
    // Deterministic test hooks
    canvas._blackoutFlip = flipBreaker;
    canvas._blackoutCrank = triggerCrank;
    canvas._blackoutBreakers = breakers;
  }

  const onKey = (e) => {
    if (ended || finishing) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      triggerCrank();
    } else if (e.key >= '1' && e.key <= '6') {
      e.preventDefault();
      flipBreaker(Number(e.key) - 1);
    }
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKey);
  }

  // Subtle electrical generator/AC hum (respects mute, cleaned up on endGame)
  const humInt = setInterval(() => {
    if (ended || finishing || sfx.muted) return;
    const pRatio = Math.max(0, Math.min(1, power / cfg.targetPower));
    const allOn = breakers.every(Boolean);
    const freq = allOn ? 62 + pRatio * 48 : 50;
    if (typeof sfx.playTone === 'function') {
      sfx.playTone(freq, 0.34, 'sine', allOn ? 0.022 : 0.014, 0, 180);
    }
  }, 420);

  // ============================================================
  // PIXEL-ART GENERATOR, METAL MCB BOX, WIRES & FLASHLIGHT MASK
  // ============================================================

  function drawGeneratorAndVoltmeter(ctx, pRatio, allOn) {
    const rx = 136;
    const ry = 172;
    const sq = feel.sampleSquash('flywheel');

    // Industrial generator steel housing + contact shadow
    drawContactShadow(ctx, rx, 268, 96, 10, 'night');
    drawWarmPixelFrame(ctx, 28, 36, 216, 238, {
      fill: '#1E2836',
      border: '#475569',
      bevel: allOn ? '#52B788' : '#7A4A28',
      outline: WARM_OUTLINE.night,
      shadow: false
    });

    // Analog Voltmeter Dial at top of generator
    const vx = rx;
    const vy = 98;
    ctx.fillStyle = '#121923';
    ctx.beginPath();
    ctx.arc(vx, vy, 42, Math.PI, 0);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#991B1B';
    ctx.beginPath();
    ctx.arc(vx, vy, 36, Math.PI, Math.PI * 1.45);
    ctx.stroke();
    ctx.strokeStyle = '#D9A441';
    ctx.beginPath();
    ctx.arc(vx, vy, 36, Math.PI * 1.45, Math.PI * 1.78);
    ctx.stroke();
    ctx.strokeStyle = '#52B788';
    ctx.beginPath();
    ctx.arc(vx, vy, 36, Math.PI * 1.78, Math.PI * 2);
    ctx.stroke();

    const nAng = Math.PI + pRatio * Math.PI;
    ctx.strokeStyle = '#FFF9EB';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    ctx.lineTo(vx + Math.cos(nAng) * 30, vy + Math.sin(nAng) * 30);
    ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(vx - 3, vy - 3, 6, 6);

    ctx.fillStyle = allOn ? '#8BF5CB' : '#FCA5A5';
    ctx.font = '800 12px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(pRatio * 220)}V / 220V`, vx, 114);

    // Spinning brass flywheel below voltmeter
    ctx.save();
    ctx.translate(rx, ry + 18);
    ctx.scale(sq.sx, sq.sy);
    ctx.fillStyle = WARM_OUTLINE.night;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2B3A4D';
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = allOn ? '#52B788' : '#E85D5D';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.rotate(rotorAngle);
    for (let k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.fillStyle = k % 2 === 0 ? '#D9A441' : '#94A3B8';
      ctx.fillRect(-4, -36, 8, 26);
    }
    ctx.fillStyle = '#182238';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#E2D2B8';
    ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ROTOR GENSET', rx, 260);
  }

  function drawMetalMcbPanel(ctx, t) {
    const optBox = getArtImage('mg_prop_blackout_mcb_box');
    const b = MCB_BOX;

    // Colorful insulated electrical cables descending from overhead metal conduit into the MCB box!
    const wireColors = ['#E85D5D', '#38BDF8', '#F5B841', '#52B788', '#C084FC', '#F2A65A'];
    ctx.fillStyle = '#334155';
    ctx.fillRect(b.x + 20, 0, b.w - 40, 26);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(b.x + 20, 22, b.w - 40, 4);

    for (let i = 0; i < 6; i++) {
      const sr = mcbSlotRect(i);
      const wx = snapPx(sr.x + sr.w / 2);
      ctx.fillStyle = WARM_OUTLINE.night;
      ctx.fillRect(wx - 4, 24, 8, b.y - 16);
      ctx.fillStyle = wireColors[i];
      ctx.fillRect(wx - 2, 24, 4, b.y - 16);
      // Lower copper output cables exiting bottom of box
      ctx.fillStyle = WARM_OUTLINE.night;
      ctx.fillRect(wx - 3, b.y + b.h, 6, STAGE_H - (b.y + b.h));
      ctx.fillStyle = breakers[i] ? wireColors[i] : '#475569';
      ctx.fillRect(wx - 1, b.y + b.h, 2, STAGE_H - (b.y + b.h));
    }

    drawContactShadow(ctx, b.x + b.w / 2, b.y + b.h + 8, b.w * 0.48, 10, 'night');
    if (optBox) {
      ctx.drawImage(optBox, b.x, b.y, b.w, b.h);
    } else {
      // Brushed industrial metal panel enclosure with rivets & danger stripes
      drawWarmPixelFrame(ctx, b.x, b.y, b.w, b.h, {
        fill: '#243040',
        border: '#475569',
        bevel: '#94A3B8',
        outline: WARM_OUTLINE.night,
        shadow: false
      });
      // Corner steel rivets
      ctx.fillStyle = '#94A3B8';
      for (const [rx, ry] of [[b.x + 10, b.y + 10], [b.x + b.w - 14, b.y + 10], [b.x + 10, b.y + b.h - 14], [b.x + b.w - 14, b.y + b.h - 14]]) {
        ctx.fillRect(rx, ry, 4, 4);
      }
      // Hazard yellow-espresso header plate
      ctx.fillStyle = '#182238';
      ctx.fillRect(b.x + 14, b.y + 14, b.w - 28, 36);
      ctx.strokeStyle = '#D9A441';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(b.x + 14, b.y + 14, b.w - 28, 36);
      ctx.fillStyle = '#FFD166';
      ctx.font = '800 12px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PANEL MCB UTAMA • 220V AC', b.x + b.w / 2, b.y + 36);

      // Horizontal copper busbar behind switches
      ctx.fillStyle = '#B87333';
      ctx.fillRect(b.x + 16, b.y + 56, b.w - 32, 6);
    }

    // Draw 6 tactile physical MCB circuit breaker toggles!
    for (let i = 0; i < breakers.length; i++) {
      const on = breakers[i];
      const sr = mcbSlotRect(i);
      const sq = feel.sampleSquash(`mcb_${i}`);
      const isHov = hoverMcb === i;
      const blinkErr = !on && Math.sin(t * 11 + i) > 0;

      ctx.save();
      ctx.translate(snapPx(sr.x + sr.w / 2), snapPx(sr.y + sr.h / 2));
      ctx.scale(sq.sx, sq.sy);
      ctx.translate(-snapPx(sr.w / 2), -snapPx(sr.h / 2));

      // Switch casing
      ctx.fillStyle = WARM_OUTLINE.night;
      ctx.fillRect(0, 0, sr.w, sr.h);
      ctx.fillStyle = on ? '#152E24' : blinkErr ? '#5C181C' : '#3B1216';
      ctx.fillRect(2, 2, sr.w - 4, sr.h - 4);
      ctx.strokeStyle = isHov ? '#FFD166' : on ? '#52B788' : '#EF4444';
      ctx.lineWidth = isHov ? 2.4 : 1.5;
      ctx.strokeRect(2, 2, sr.w - 4, sr.h - 4);

      // LED status indicator at top
      ctx.fillStyle = on ? '#52B788' : blinkErr ? '#FF6B6B' : '#991B1B';
      ctx.fillRect(sr.w / 2 - 5, 8, 10, 8);

      // Switch recessed channel
      ctx.fillStyle = '#0F1722';
      ctx.fillRect(9, 22, sr.w - 18, 52);

      // Physical toggle handle (UP = ON green, DOWN = TRIPPED red)
      const leverY = on ? 25 : 49;
      ctx.fillStyle = WARM_OUTLINE.night;
      ctx.fillRect(10, leverY - 1, sr.w - 20, 24);
      ctx.fillStyle = on ? '#2E8B6A' : '#DC2626';
      ctx.fillRect(11, leverY, sr.w - 22, 22);
      ctx.fillStyle = on ? '#A7F3D0' : '#FECACA';
      ctx.fillRect(12, leverY + 2, sr.w - 24, 4);

      // Crisp MCB number & state label
      ctx.fillStyle = on ? '#8BF5CB' : '#FCA5A5';
      ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(on ? 'ON' : 'TRIP', sr.w / 2, 90);
      ctx.fillStyle = '#E2D2B8';
      ctx.fillText(`[${i + 1}]`, sr.w / 2, 104);

      ctx.restore();
    }
  }

  function drawFreezerAndPowerBar(ctx, pRatio) {
    // Freezer Cold-Chain Panel (right side x=618..792, y=36..244)
    drawWarmPixelFrame(ctx, 618, 36, 174, 172, {
      fill: '#182430',
      border: '#3B5168',
      bevel: pRatio > 0.55 ? '#7DD3FC' : '#E85D5D',
      outline: WARM_OUTLINE.night,
      shadow: true
    });
    const tempC = Math.round(4 - pRatio * 22);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9BD4F5';
    ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('FREEZER ES & SUSU', 705, 62);
    drawMinigamePixelIcon(ctx, 'snowflake', 705, 88, 22);
    ctx.fillStyle = tempC <= -8 ? '#7DD3FC' : tempC <= -2 ? '#FFD166' : '#FF8585';
    ctx.font = '800 28px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`${tempC}°C`, 705, 134);
    ctx.fillStyle = tempC <= -8 ? '#8BF5CB' : '#FCA5A5';
    ctx.font = '800 11.5px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText(tempC <= -8 ? 'SUHU AMAN!' : 'ES MULAI MENCAIR!', 705, 162);

    // Vertical Charge Bar on right (x=618..792, y=224..400)
    drawWarmPixelFrame(ctx, 618, 224, 174, 176, {
      fill: '#1D1824',
      border: '#4A2B18',
      bevel: '#D9A441',
      outline: WARM_OUTLINE.night,
      shadow: true
    });
    ctx.fillStyle = '#FAD4A6';
    ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`DAYA GENSET`, 705, 248);
    ctx.fillStyle = '#FFFDF5';
    ctx.font = '800 22px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`${Math.round(displayPower)}%`, 705, 278);

    // Segmented battery/power meter
    const bx = 640;
    const by = 294;
    const bw = 130;
    const bh = 22;
    ctx.fillStyle = '#120D14';
    ctx.fillRect(bx, by, bw, bh);
    const fillW = snapPx(bw * pRatio);
    ctx.fillStyle = pRatio >= 0.8 ? '#52B788' : pRatio >= 0.45 ? '#F5B841' : '#E85D5D';
    ctx.fillRect(bx + 2, by + 2, Math.max(0, fillW - 4), bh - 4);
    for (let s = 1; s < 10; s++) {
      ctx.fillStyle = '#1D1824';
      ctx.fillRect(bx + snapPx((bw * s) / 10), by, 2, bh);
    }
    ctx.fillStyle = '#E2D2B8';
    ctx.font = '700 11px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText(`Target Stabil: ${cfg.targetPower}%`, 705, 344);
    ctx.fillStyle = breakers.every(Boolean) ? '#8BF5CB' : '#FF9C9C';
    ctx.fillText(breakers.every(Boolean) ? 'SIAP DIPOMPA!' : 'MCB ADA YANG ANJLOK!', 705, 366);
  }

  function drawCrankButtonOnCanvas(ctx, allOn) {
    const cr = CRANK_BTN;
    const sq = feel.sampleSquash('crank_btn');
    const cx = cr.x + cr.w / 2;
    const cy = cr.y + cr.h / 2;

    ctx.save();
    ctx.translate(snapPx(cx), snapPx(cy));
    ctx.scale(sq.sx, sq.sy);
    ctx.translate(-snapPx(cr.w / 2), -snapPx(cr.h / 2));

    drawWarmPixelFrame(ctx, 0, 0, cr.w, cr.h, {
      fill: allOn ? (hoverCrank ? '#D9962B' : '#B8761A') : '#4A2020',
      border: allOn ? '#6B4310' : '#7F1D1D',
      bevel: allOn ? '#FFF1C9' : '#F29494',
      shadow: true
    });

    // Animated physical crank lever on left side of button
    const leverDrop = snapPx(crankKick * 18);
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(16, 18, 12, 64);
    ctx.fillStyle = '#D9A441';
    ctx.fillRect(10, 22 + leverDrop, 24, 14);
    ctx.fillStyle = '#FFF1C9';
    ctx.fillRect(12, 24 + leverDrop, 20, 4);

    ctx.textAlign = 'left';
    ctx.fillStyle = allOn ? '#1E1108' : '#FFD6D6';
    ctx.font = '800 14px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText('POMPA GENSET', 46, 40);
    ctx.fillStyle = allOn ? '#2C1B12' : '#FCA5A5';
    ctx.font = '800 12px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`+${cfg.crankGain}% • [SPASI]`, 46, 62);
    ctx.fillStyle = allOn ? '#FFF8E4' : '#FFB0B0';
    ctx.font = '700 10.5px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText(allOn ? 'KLIK CEPAT / TEKAN SPASI!' : 'NAIKKAN MCB MERAH DULU', 46, 84);
    ctx.restore();
  }

  function drawDynamicDarknessAndFlashlight(ctx, W, H, pRatio, t) {
    // Darkness opacity fades cleanly from 0.72 (blackout) -> 0.05 (near 100% power!)
    const darkness = Math.max(0.04, (1 - pRatio) * 0.68);
    if (lightMaskCtx && lightMaskCanvas && darkness > 0.06) {
      lightMaskCtx.globalCompositeOperation = 'source-over';
      lightMaskCtx.clearRect(0, 0, W, H);
      lightMaskCtx.fillStyle = `rgba(14, 20, 36, ${darkness.toFixed(3)})`;
      lightMaskCtx.fillRect(0, 0, W, H);

      // Punch warm flashlight/candle viewing hole at cursor + ambient glow around MCB & crank
      lightMaskCtx.globalCompositeOperation = 'destination-out';
      const fx = mouse.inside ? mouse.x : MCB_BOX.x + MCB_BOX.w / 2 + Math.sin(t * 1.3) * 40;
      const fy = mouse.inside ? mouse.y : MCB_BOX.y + MCB_BOX.h / 2 + Math.cos(t * 1.1) * 20;
      const flicker = 1 + Math.sin(t * 18) * 0.03;
      const rad = Math.round((155 + pRatio * 90) * flicker);
      const hole = lightMaskCtx.createRadialGradient(fx, fy, 24, fx, fy, rad);
      hole.addColorStop(0, 'rgba(0,0,0,1)');
      hole.addColorStop(0.68, 'rgba(0,0,0,0.72)');
      hole.addColorStop(1, 'rgba(0,0,0,0)');
      lightMaskCtx.fillStyle = hole;
      lightMaskCtx.beginPath();
      lightMaskCtx.arc(fx, fy, rad, 0, Math.PI * 2);
      lightMaskCtx.fill();

      // Secondary faint emergency candle glow near crank button
      const candle = lightMaskCtx.createRadialGradient(136, 340, 12, 136, 340, 125);
      candle.addColorStop(0, 'rgba(0,0,0,0.85)');
      candle.addColorStop(1, 'rgba(0,0,0,0)');
      lightMaskCtx.fillStyle = candle;
      lightMaskCtx.beginPath();
      lightMaskCtx.arc(136, 340, 125, 0, Math.PI * 2);
      lightMaskCtx.fill();

      ctx.drawImage(lightMaskCanvas, 0, 0);

      // Warm amber flashlight rim tint
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const warmBeam = ctx.createRadialGradient(fx, fy, 8, fx, fy, rad * 0.85);
      warmBeam.addColorStop(0, 'rgba(255, 224, 150, 0.22)');
      warmBeam.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = warmBeam;
      ctx.fillRect(fx - rad, fy - rad, rad * 2, rad * 2);
      ctx.restore();
    }

    // Power-restored dramatic white-gold screen flash!
    if (whiteFlash > 0.01) {
      ctx.fillStyle = `rgba(255, 250, 232, ${Math.min(0.92, whiteFlash).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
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

    displayPower += (power - displayPower) * Math.min(1, rawDt * 8);
    const pRatio = Math.max(0, Math.min(1, displayPower / cfg.targetPower));
    const allOn = breakers.every(Boolean);
    rotorAngle += simDt * (allOn ? 2.6 + pRatio * 15 : 0.7);
    if (crankKick > 0) crankKick = Math.max(0, crankKick - rawDt * 5.5);
    if (whiteFlash > 0) whiteFlash = Math.max(0, whiteFlash - rawDt * 2.1);

    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const s = smokePuffs[i];
      s.life -= rawDt;
      s.x += s.vx * rawDt;
      s.y += s.vy * rawDt;
      s.size += rawDt * 8;
      if (s.life <= 0) smokePuffs.splice(i, 1);
    }

    const criticalIntensity = timeLeft <= cfg.urgentSec ? 1 - Math.max(0, timeLeft) / Math.max(1, cfg.urgentSec) : 0;

    scene.render(elapsed, {
      feel,
      atmosphere: {
        dust: true,
        criticalIntensity
      },
      drawBg: (ctx, W, H, cache) => {
        const optBg = getArtImage('mg_bg_blackout_kitchen_dark');
        if (optBg) {
          ctx.drawImage(optBg, 0, 0, W, H);
          return;
        }
        const cached = cache.getOrBake('blackout_kitchen_dark_bg', W, H, (octx, ow, oh) => {
          drawKopitiamTilesTexture(octx, 0, 0, ow, oh, {
            tileSize: 28,
            tileA: '#334155',
            tileB: '#1E2D3B',
            accent: '#263345',
            grout: '#141B2D'
          });
          octx.fillStyle = 'rgba(18, 25, 42, 0.56)';
          octx.fillRect(0, 0, ow, oh);
          drawOrderedDither(octx, 0, oh - 46, ow, 46, '#141B2D', 0.55, 2);
        });
        if (cached) ctx.drawImage(cached, 0, 0);
      },
      drawEntities: (ctx, W, H, t) => {
        drawGeneratorAndVoltmeter(ctx, pRatio, allOn);
        drawMetalMcbPanel(ctx, t);
        drawFreezerAndPowerBar(ctx, pRatio);
        drawCrankButtonOnCanvas(ctx, allOn);

        // Rising electrical trip smoke puffs
        for (const s of smokePuffs) {
          ctx.fillStyle = `rgba(186, 198, 212, ${(Math.max(0, s.life) * 0.45).toFixed(2)})`;
          const sz = snapPx(s.size);
          ctx.fillRect(snapPx(s.x - sz / 2), snapPx(s.y - sz / 2), sz, sz);
        }
      },
      drawFg: (ctx, W, H, t) => {
        drawDynamicDarknessAndFlashlight(ctx, W, H, pRatio, t);
        if (combo >= 2) {
          drawDiegeticComboMeter(ctx, W / 2, 26, combo);
        }
      }
    });

    rafId = requestAnimationFrame(tick);
  }

  // Randomly trip a breaker periodically with electric sparks & rising smoke!
  const tripInt = setInterval(() => {
    if (ended || finishing) return;
    const i = Math.floor(Math.random() * breakers.length);
    breakers[i] = false;
    power = Math.max(cfg.minPowerAfterTrip, power - cfg.tripPowerLoss);
    combo = 0;
    updateMinigameComboMeter(root, 'mge4-combo', combo);
    const sr = mcbSlotRect(i);
    sfx.mgBuzz();
    feel.triggerDirectionalShake(7, 4, 0.22);
    feel.triggerSquash(`mcb_${i}`, 1.24, 0.78, 0.24);
    feel.spawnParticles(sr.x + sr.w / 2, sr.y + 44, 'electric', 14);
    feel.spawnParticles(sr.x + sr.w / 2, sr.y + 44, 'bad', 8);
    spawnSmoke(sr.x + sr.w / 2, sr.y + 38, 7);
    feel.spawnFloatNumber(sr.x + sr.w / 2, sr.y - 6, `MCB #${i + 1} TRIP!`, '#FF9C9C', { size: 13 });
    triggerStageShake(stageEl, 'soft');
    spawnMinigameFloatPop(stageEl, `MCB #${i + 1} ANJLOK!`, 'bad');
    if (msgEl) {
      msgEl.innerHTML = `<strong class="text-danger">Beban melonjak! MCB #${i + 1} anjlok & berasap — klik [${i + 1}] untuk menyalakan kembali!</strong>`;
    }
    updatePwrUi();
  }, cfg.tripIntervalMs);

  const timerInt = setInterval(() => {
    if (ended || finishing) return;
    timeLeft--;
    if (timerEl) {
      timerEl.textContent = `${timeLeft}s`;
      if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
    }
    updateMinigameTimerBar(root, 'mge4-tbar', timeLeft, maxDuration, cfg.urgentSec);
    if (timeLeft <= 0) {
      finishing = true;
      clearInterval(tripInt);
      clearInterval(timerInt);
      clearInterval(humInt);
      sfx.mgBuzz();
      feel.triggerDirectionalShake(10, 4, 0.28);
      triggerStageShake(stageEl, 'hard');
      showMinigameOutcomeBanner(stageEl, false, 'LISTRIK PADAM TOTAL!', 'Genset gagal stabil tepat waktu.');
      finishTimeout = setTimeout(() => endGame(false), 620);
    }
  }, 1000);

  function endGame(won) {
    if (ended) return;
    ended = true;
    clearInterval(tripInt);
    clearInterval(timerInt);
    clearInterval(humInt);
    clearTimeout(finishTimeout);
    cancelAnimationFrame(rafId);
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('keydown', onKey);
    }
    finish(won, { headline: won ? `Genset ${cfg.targetPower}% Stabil! Freezer & Kedai Selamat!` : 'Gagal Nyalakan Genset — Es & Susu Mencair!' });
  }

  updateMinigameTimerBar(root, 'mge4-tbar', timeLeft, maxDuration, cfg.urgentSec);
  rafId = requestAnimationFrame(tick);
}
