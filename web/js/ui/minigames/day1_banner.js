// HARI 1: SABOTASE SPANDUK RIVAL — Hi-Bit 3-Layer Pixel Art Storefront, Smear Cut, Impact Frame & Parallax

import { MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import { getMinigameArtImage, getPortraitUrl } from '../../render/pixelArtAtlas.js';
import {
  createGameFeelEngine,
  createThreeLayerScene,
  drawContactShadow,
  drawDiegeticComboMeter,
  drawMinigamePixelIcon,
  drawOrderedDither,
  drawWarmPixelFrame,
  drawWetAsphaltTexture,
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

export function runDay1Banner(root, finish) {
  const cfg = MINIGAME_BALANCE.day1_banner;
  const maxDuration = cfg.durationSec;
  let timeLeft = maxDuration;
  let ended = false;
  let finishing = false;
  let finishTimeout = 0;
  let rafId = 0;
  let lastTs = 0;
  let elapsed = 0;
  let combo = 0;

  // 4 Physical Rope Anchor Points tied to the rival banner corners
  const knots = [
    { id: 0, x: 186, y: 122, nailX: 148, nailY: 102, cut: false, cutAt: 0 },
    { id: 1, x: 634, y: 122, nailX: 672, nailY: 102, cut: false, cutAt: 0 },
    { id: 2, x: 186, y: 244, nailX: 148, nailY: 258, cut: false, cutAt: 0 },
    { id: 3, x: 634, y: 244, nailX: 672, nailY: 258, cut: false, cutAt: 0 }
  ];

  let bannerFall = 0;
  let bannerTilt = 0;
  let board = { x: 86, y: 318, w: 146, h: 86, dragging: false, placed: false };
  const targetZone = { x: 544, y: 306, w: 174, h: 102 };

  // Dynamic camera zoom, cursor parallax, slash smears & monochrome impact frame
  let mouse = { x: STAGE_W / 2, y: STAGE_H / 2, inside: false };
  let camZoom = 1.0;
  let impactFrameMs = 0;
  let scissorSnapT = 0;
  const slashSmears = []; // { x, y, ang, life, maxLife }

  const allCut = () => knots.every((k) => k.cut);

  root.innerHTML = `
    <div class="mg-stage-shell mg-pixel-shell" id="mg1-stage">
      <div class="mg-header">
        <div>
          <span class="pixel-badge">MINIGAME HARI 1 • SUBUH 05:30</span>
          <h2 style="margin-top:6px;display:flex;align-items:center;gap:8px;">
            ${renderMinigamePixelIcon('scissors', '', 22)} Robek Spanduk Rival & Pasang Papan Menu
          </h2>
        </div>
        <div class="mg-timer-box">
          ${renderMinigameComboMeter('mg1-combo')}
          <span id="mg1-step" class="pixel-badge gold">POTONG ${knots.length} TALI</span>
          <div id="mg1-timer" class="mg-timer">${timeLeft.toFixed(1)}s</div>
        </div>
      </div>
      ${renderMinigameTimerBar('mg1-tbar', 'gold')}

      <div class="mg-canvas-frame">
        <canvas id="mg1-canvas" class="mg-canvas mg-stage-canvas" width="${STAGE_W}" height="${STAGE_H}"></canvas>
      </div>

      <div class="mg-stage-footer">
        <img src="${getPortraitUrl('awen')}" class="mg-res-portrait" style="width:40px;height:40px;" alt="Awen" />
        <div id="mg1-msg" class="mg-footer-msg">
          1) Klik <strong>4 simpul tali tambang</strong> untuk menjatuhkan spanduk Bryan, lalu 2) <strong>seret Papan Menu kayu</strong> ke zona trotoar hijau!
        </div>
        <div class="mg-key-hints mono">[1-4] POTONG TALI • SERET / [SPASI] PASANG</div>
      </div>
    </div>
  `;

  const stageEl = root.querySelector('#mg1-stage');
  const canvas = root.querySelector('#mg1-canvas');
  const timerEl = root.querySelector('#mg1-timer');
  const stepEl = root.querySelector('#mg1-step');
  const msgEl = root.querySelector('#mg1-msg');

  const scene = createThreeLayerScene(canvas, STAGE_W, STAGE_H, 'dawn');
  const feel = createGameFeelEngine();

  function cutKnot(index) {
    if (ended || finishing) return;
    const k = knots[index];
    if (!k || k.cut) return;

    const executeCut = () => {
      if (ended || finishing || k.cut) return;
      k.cut = true;
      k.cutAt = elapsed;
      combo++;
      scissorSnapT = 0.22;
      updateMinigameComboMeter(root, 'mg1-combo', combo);

      slashSmears.push({
        x: k.x,
        y: k.y,
        ang: index % 2 === 0 ? -0.55 : 0.55,
        life: 0.2,
        maxLife: 0.2
      });

      const isFinalCut = allCut();
      sfx.mgWhoosh(1);
      sfx.hit();
      sfx.mgCombo(combo);
      feel.triggerHitstop(isFinalCut ? 75 : 55);
      feel.triggerDirectionalShake(isFinalCut ? 10 : 7, isFinalCut ? 5 : -3, isFinalCut ? 0.26 : 0.18);
      feel.triggerSquash('banner', 1.16, 0.86, 0.24);
      feel.spawnParticles(k.x, k.y, 'spark', 14);
      feel.spawnParticles(k.x, k.y, 'paper', 10);
      feel.spawnFloatNumber(k.x, k.y - 16, 'KRAK!', '#FFD166', { size: 15 });

      const remaining = knots.filter((item) => !item.cut).length;
      if (isFinalCut) {
        // Dramatic warm monochrome-gold impact frame on final rope snap!
        impactFrameMs = 68;
        sfx.impactHit();
        if (stepEl) stepEl.textContent = 'SERET PAPAN KE ZONA HIJAU!';
        if (msgEl) {
          msgEl.innerHTML = `<strong class="text-good">SPANDUK ROBEK TOTAL! Sekarang seret Papan Menu kayu ke zona trotoar hijau (atau tekan SPASI)!</strong>`;
        }
        feel.spawnParticles(410, 180, 'good', 20);
        feel.spawnFloatNumber(410, 162, 'ROBEK TOTAL!', '#8BF5CB', { size: 18 });
        spawnMinigameFloatPop(stageEl, 'ROBEK TOTAL!', 'good');
      } else if (stepEl) {
        stepEl.textContent = `POTONG ${remaining} TALI`;
      }
    };

    // Short 40ms scissor anticipation windup before snap!
    scissorSnapT = 0.28;
    feel.scheduleAnticipation(40, executeCut);
    if (typeof window === 'undefined' || !window.requestAnimationFrame) executeCut();
  }

  function completePlacement() {
    if (ended || finishing || !allCut()) return;
    finishing = true;
    board.dragging = false;
    board.placed = true;
    board.x = targetZone.x + 14;
    board.y = targetZone.y + 8;
    const cx = board.x + board.w / 2;
    const cy = board.y + board.h / 2;

    sfx.stamp();
    sfx.mgSuccess(2);
    sfx.mgWhoosh(1);
    impactFrameMs = 55;
    feel.triggerHitstop(65);
    feel.triggerDirectionalShake(0, 6, 0.22);
    feel.triggerSquash('board', 1.28, 0.74, 0.28);
    feel.spawnParticles(cx, cy, 'good', 22);
    feel.spawnParticles(cx, cy + 28, 'dust', 12);
    feel.spawnFloatNumber(cx, cy - 22, 'TERPASANG!', '#FFF1C9', { size: 16 });
    showMinigameOutcomeBanner(stageEl, true, 'PAPAN HOK SENG BERDIRI KOKOH!', 'Pelanggan pagi langsung melirik kedai!');
    finishTimeout = setTimeout(() => endGame(true), 620);
  }

  function getPos(e) {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return null;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: ((e.clientX - r.left) / r.width) * STAGE_W,
      y: ((e.clientY - r.top) / r.height) * STAGE_H
    };
  }

  function releaseDrag() {
    if (!board.dragging || ended || finishing) return;
    board.dragging = false;
    const cx = board.x + board.w / 2;
    const cy = board.y + board.h / 2;
    if (cx >= targetZone.x && cx <= targetZone.x + targetZone.w && cy >= targetZone.y && cy <= targetZone.y + targetZone.h) {
      completePlacement();
    } else {
      sfx.mgBuzz();
      feel.triggerSquash('board', 1.15, 0.86, 0.2);
      feel.spawnParticles(cx, cy + 32, 'dust', 6);
    }
  }

  if (canvas) {
    canvas.onpointerdown = (e) => {
      if (ended || finishing) return;
      const p = getPos(e);
      if (!p) return;
      mouse = { x: p.x, y: p.y, inside: true };

      if (!allCut()) {
        for (const k of knots) {
          if (!k.cut && Math.hypot(p.x - k.x, p.y - k.y) < 52) {
            cutKnot(k.id);
            return;
          }
        }
        // Clicked away from rope knots
        sfx.mgBuzz();
        feel.triggerDirectionalShake(4, 0, 0.12);
        feel.spawnParticles(p.x, p.y, 'dust', 5);
      } else if (!board.placed) {
        if (p.x >= board.x - 8 && p.x <= board.x + board.w + 8 && p.y >= board.y - 8 && p.y <= board.y + board.h + 8) {
          board.dragging = true;
          sfx.click();
          feel.triggerSquash('board', 0.92, 1.1, 0.18);
        }
      }
    };

    canvas.onpointermove = (e) => {
      const p = getPos(e);
      if (!p) return;
      mouse = { x: p.x, y: p.y, inside: true };
      if (ended || finishing || !board.dragging) return;
      board.x = Math.max(12, Math.min(STAGE_W - board.w - 12, p.x - board.w / 2));
      board.y = Math.max(242, Math.min(STAGE_H - board.h - 10, p.y - board.h / 2));
    };

    canvas.onpointerup = releaseDrag;
    canvas.onpointerleave = () => {
      mouse.inside = false;
      releaseDrag();
    };

    // Clean test hooks (zero impact on gameplay)
    canvas._day1CutKnot = cutKnot;
    canvas._day1PlaceBoard = completePlacement;
    canvas._day1Expire = () => {
      timeLeft = 0;
      triggerTimeoutLoss();
    };
  }

  const onKeyDown = (e) => {
    if (ended || finishing) return;
    if (e.key >= '1' && e.key <= '4') {
      e.preventDefault();
      cutKnot(Number(e.key) - 1);
    } else if ((e.key === ' ' || e.key === 'Enter') && allCut() && !board.placed) {
      e.preventDefault();
      completePlacement();
    }
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKeyDown);
  }

  function triggerTimeoutLoss() {
    if (ended || finishing) return;
    finishing = true;
    sfx.mgBuzz();
    feel.triggerDirectionalShake(10, 4, 0.28);
    triggerStageShake(stageEl, 'hard');
    showMinigameOutcomeBanner(stageEl, false, 'WAKTU SUBUH HABIS!', 'Spanduk Bryan masih menutupi ruko Hok Seng!');
    finishTimeout = setTimeout(() => endGame(false), 620);
  }

  // ============================================================
  // LAYERED 3-TONE PIXEL-ART STOREFRONT, BANNER, BOARD & PARALLAX
  // ============================================================

  function drawShophouseFacadeBg(ctx, W, H) {
    // 1. Dawn Sky Gradient + Bayer 4x4 Dithering
    const sky = ctx.createLinearGradient(0, 0, 0, 125);
    sky.addColorStop(0, '#2B3E63');
    sky.addColorStop(0.55, '#6E7DA2');
    sky.addColorStop(1, '#E89B6C');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 125);
    drawOrderedDither(ctx, 0, 56, W, 24, '#FAD4A6', 0.24, 2);

    // Distant neighboring Pecinan shophouse silhouettes
    ctx.fillStyle = '#2A2538';
    ctx.fillRect(0, 68, 92, 232);
    ctx.fillRect(W - 92, 62, 92, 238);

    // 2. Main Hok Seng Peranakan Shophouse Facade (3-tone cream stucco + terracotta roof)
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(72, 28, W - 144, 278);
    // Midtone stucco wall + highlight & shadow bands
    ctx.fillStyle = '#E6D2AE';
    ctx.fillRect(76, 62, W - 152, 240);
    ctx.fillStyle = '#F5E7C9';
    ctx.fillRect(76, 62, W - 152, 16);
    ctx.fillStyle = '#C9B189';
    ctx.fillRect(76, 276, W - 152, 26);

    // 3-Tone Terracotta Tiled Roof Eave
    ctx.fillStyle = '#8F311F';
    ctx.fillRect(66, 26, W - 132, 38);
    ctx.fillStyle = '#B84A32';
    ctx.fillRect(68, 28, W - 136, 24);
    ctx.fillStyle = '#D96B4B';
    ctx.fillRect(70, 30, W - 140, 6);
    for (let tx = 80; tx < W - 80; tx += 18) {
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(tx, 34, 2, 28);
      ctx.fillStyle = '#E68A66';
      ctx.fillRect(tx + 2, 34, 3, 20);
    }

    // Left & Right Jade Louvered Windows + Glowing Interior Warmth
    for (const wx of [106, W - 210]) {
      drawWarmPixelFrame(ctx, wx, 140, 104, 114, { fill: '#4A2B18', border: '#246E54', bevel: '#52B788', shadow: false });
      ctx.fillStyle = '#FFCA5C';
      ctx.fillRect(wx + 10, 150, 84, 72);
      ctx.fillStyle = '#FFF1C9';
      ctx.fillRect(wx + 14, 154, 26, 24);
      // Window mullions
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(wx + 50, 150, 4, 72);
      ctx.fillRect(wx + 10, 184, 84, 4);
      // Lower wooden wainscot
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(wx + 10, 224, 84, 24);
    }

    // Center Open Double Wooden Doors (warm glowing kopitiam interior!)
    drawWarmPixelFrame(ctx, 316, 134, 188, 168, { fill: '#FFCA5C', border: '#4A2B18', bevel: '#A86E3E', shadow: false });
    ctx.fillStyle = '#D9822B';
    ctx.fillRect(322, 140, 176, 156);
    ctx.fillStyle = '#FFE08A';
    ctx.fillRect(346, 154, 128, 142);
    // Open folding doors left & right
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(322, 140, 26, 156);
    ctx.fillRect(472, 140, 26, 156);
    ctx.fillStyle = '#246E54';
    ctx.fillRect(326, 148, 18, 60);
    ctx.fillRect(476, 148, 18, 60);

    // 3. Textured Sidewalk & Wet Dawn Asphalt Street
    ctx.fillStyle = '#7A6B62';
    ctx.fillRect(0, 302, W, 52);
    ctx.fillStyle = '#9C8C80';
    ctx.fillRect(0, 302, W, 4);
    for (let sx = 0; sx < W; sx += 44) {
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(sx, 302, 2, 52);
    }
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(0, 352, W, 4);
    drawWetAsphaltTexture(ctx, 0, 356, W, H - 356, { base: '#2D2434', wet: '#1E2D47' });
  }

  function drawHeritageSignboardAndLanterns(ctx, t) {
    // 3-Tone Carved Teak Hok Seng Signboard
    drawContactShadow(ctx, 410, 126, 206, 8, 'dawn');
    drawWarmPixelFrame(ctx, 202, 62, 416, 62, { fill: '#3A2112', border: '#4A2B18', bevel: '#D9A441', shadow: false });
    drawWoodGrainTexture(ctx, 208, 68, 404, 50, { base: '#4E2D18', dark: '#341D10', light: '#6B3F24', plankH: 17 });
    ctx.strokeStyle = '#E6B245';
    ctx.lineWidth = 2;
    ctx.strokeRect(210, 70, 400, 46);

    ctx.textAlign = 'center';
    ctx.font = '800 17px "Press Start 2P", Consolas, monospace';
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillText('KEDAI KOPI HOK SENG', 411, 97);
    ctx.fillStyle = '#FFF1C9';
    ctx.fillText('KEDAI KOPI HOK SENG', 410, 96);

    ctx.font = '700 11px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = '#FAD4A6';
    ctx.fillText('EST. 1998 • KOPI SARING & ROTI SRIKAYA', 410, 111);

    // Swaying warm yellow kopitiam lanterns
    const sway = snapPx(Math.sin(t * 2.4) * 3);
    for (const lx of [162, 658]) {
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(lx - 1, 62, 2, 18);
      ctx.fillRect(lx - 11 + sway, 78, 22, 26);
      ctx.fillStyle = '#C93B3B';
      ctx.fillRect(lx - 9 + sway, 80, 18, 22);
      ctx.fillStyle = '#FFCA5C';
      ctx.fillRect(lx - 6 + sway, 84, 12, 14);
      ctx.fillStyle = '#FFF9D6';
      ctx.fillRect(lx - 3 + sway, 86, 6, 8);
    }
  }

  function drawRivalBannerAndRopes(ctx, t) {
    const optBanner = getMinigameArtImage('day1_banner', 'banner_rival');

    // Draw dangling cut rope tails still hanging from wall nails
    for (const k of knots) {
      // Wall nail
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(k.nailX - 4, k.nailY - 4, 8, 8);
      ctx.fillStyle = '#D9A441';
      ctx.fillRect(k.nailX - 2, k.nailY - 2, 4, 4);

      if (k.cut) {
        const wag = snapPx(Math.sin(t * 6 + k.id) * 4);
        ctx.strokeStyle = WARM_OUTLINE.primary;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(k.nailX, k.nailY);
        ctx.lineTo(k.nailX + wag, k.nailY + 26);
        ctx.stroke();
        ctx.strokeStyle = '#C89B63';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }

    if (bannerFall >= 300) return;

    const sq = feel.sampleSquash('banner');
    const flutter = allCut() ? 0 : Math.sin(t * 4.2) * 2.5;

    ctx.save();
    ctx.translate(410, 183 + bannerFall);
    ctx.rotate(bannerTilt);
    ctx.scale(sq.sx, sq.sy);
    ctx.globalAlpha = Math.max(0, 1 - bannerFall / 290);

    // Contact shadow behind banner onto facade
    ctx.fillStyle = WARM_OUTLINE.shadowWarm;
    ctx.fillRect(-228, -64 + flutter, 464, 144);

    if (optBanner) {
      ctx.drawImage(optBanner, -234, -72 + flutter, 468, 144);
    } else {
      // 3-Tone Harmonized Fabric Banner (muted magenta + teal trim per ART_STYLE.md)
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-236, -74 + flutter, 472, 148);
      ctx.fillStyle = '#B82E6B';
      ctx.fillRect(-232, -70 + flutter, 464, 140);
      // Fabric fold highlights & dithered shading creases
      ctx.fillStyle = '#D94E8A';
      ctx.fillRect(-232, -70 + flutter, 464, 24);
      ctx.fillStyle = '#8A1C4E';
      ctx.fillRect(-232, 46 + flutter, 464, 24);
      drawOrderedDither(ctx, -230, 32 + flutter, 460, 16, '#8A1C4E', 0.45, 2);
      // Vertical cloth drape folds
      for (const fx of [-140, -30, 86, 174]) {
        ctx.fillStyle = 'rgba(255, 210, 232, 0.14)';
        ctx.fillRect(fx, -68 + flutter, 10, 136);
        ctx.fillStyle = 'rgba(42, 26, 20, 0.16)';
        ctx.fillRect(fx + 10, -68 + flutter, 8, 136);
      }
      // Muted teal trim border
      ctx.strokeStyle = '#4AC6B7';
      ctx.lineWidth = 4;
      ctx.strokeRect(-226, -64 + flutter, 452, 128);

      ctx.textAlign = 'center';
      ctx.font = '800 20px "Press Start 2P", Consolas, monospace';
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillText('BRYAN CAFE', 2, -10 + flutter);
      ctx.fillStyle = '#FFF8F0';
      ctx.fillText('BRYAN CAFE', 0, -12 + flutter);

      ctx.font = '800 13px "JetBrains Mono", Consolas, monospace';
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillText('DISKON 50% SEBERANG JALAN!', 1, 27 + flutter);
      ctx.fillStyle = '#FFD166';
      ctx.fillText('DISKON 50% SEBERANG JALAN!', 0, 26 + flutter);
    }
    ctx.restore();

    // Draw uncut taut hemp ropes + pulsing pixel scissors target badges!
    if (!allCut()) {
      for (const k of knots) {
        if (k.cut) continue;
        // Taut twisted rope from wall nail to banner grommet
        ctx.strokeStyle = WARM_OUTLINE.primary;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(k.nailX, k.nailY);
        ctx.lineTo(k.x, k.y);
        ctx.stroke();
        ctx.strokeStyle = '#D9B174';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Brass grommet ring + pulsing clickable knot medallion
        const pulse = Math.sin(t * 7 + k.id * 1.3) * 2.5;
        const rad = Math.round(21 + pulse);
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.beginPath();
        ctx.arc(k.x, k.y, rad + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F5B841';
        ctx.beginPath();
        ctx.arc(k.x, k.y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#C93B3B';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        drawMinigamePixelIcon(ctx, 'scissors', k.x, k.y, 18);

        // Key shortcut pip [1..4]
        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(k.x - 10, k.y + 18, 20, 14);
        ctx.fillStyle = '#FFF1C9';
        ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${k.id + 1}`, k.x, k.y + 29);
      }
    }
  }

  function drawChalkboardAndTarget(ctx, t) {
    const ready = allCut();
    const pulse = 0.5 + Math.sin(t * 6) * 0.5;

    // Sidewalk Target Drop Zone
    ctx.save();
    ctx.fillStyle = ready ? `rgba(69, 209, 158, ${(0.22 + pulse * 0.16).toFixed(2)})` : 'rgba(30, 22, 18, 0.42)';
    ctx.fillRect(targetZone.x, targetZone.y, targetZone.w, targetZone.h);
    ctx.strokeStyle = ready ? `rgba(139, 245, 203, ${(0.72 + pulse * 0.28).toFixed(2)})` : 'rgba(226, 210, 184, 0.35)';
    ctx.lineWidth = ready ? 3 : 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(targetZone.x, targetZone.y, targetZone.w, targetZone.h);
    ctx.setLineDash([]);
    drawMinigamePixelIcon(ctx, ready ? 'star' : 'map', targetZone.x + targetZone.w / 2, targetZone.y + 28, 18);
    ctx.fillStyle = ready ? '#CCF5E4' : '#CBB79C';
    ctx.font = '800 11.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TARUH PAPAN', targetZone.x + targetZone.w / 2, targetZone.y + 58);
    ctx.fillText('DI SINI', targetZone.x + targetZone.w / 2, targetZone.y + 76);
    ctx.restore();

    // Draggable 3-Tone Stardew Teak A-Frame Chalkboard!
    const optBoard = getMinigameArtImage('day1_banner', 'chalkboard');
    const sq = feel.sampleSquash('board');
    const liftY = board.dragging ? -8 : 0;
    const bx = board.x + board.w / 2;
    const by = board.y + board.h / 2 + liftY;

    drawContactShadow(ctx, bx, board.y + board.h + 4, board.dragging ? 56 : 70, board.dragging ? 7 : 10, 'dawn');

    ctx.save();
    ctx.translate(snapPx(bx), snapPx(by));
    ctx.scale(sq.sx, sq.sy);
    ctx.translate(-snapPx(board.w / 2), -snapPx(board.h / 2));

    if (optBoard) {
      ctx.drawImage(optBoard, 0, 0, board.w, board.h);
    } else {
      // Wooden A-frame bottom legs
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(10, board.h - 4, 12, 12);
      ctx.fillRect(board.w - 22, board.h - 4, 12, 12);
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(12, board.h - 2, 8, 8);
      ctx.fillRect(board.w - 20, board.h - 2, 8, 8);

      // 3-Tone Wooden Chalkboard Frame
      drawWarmPixelFrame(ctx, 0, 0, board.w, board.h, {
        fill: '#1D3329',
        border: '#5C3A21',
        bevel: ready ? '#8BF5CB' : '#A86E3E',
        shadow: false
      });

      // Crisp chalk menu items using pixel icons (0 OS emojis!)
      drawMinigamePixelIcon(ctx, 'coffee', 22, 24, 15);
      drawMinigamePixelIcon(ctx, 'bread', 22, 46, 15);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFF9EB';
      ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('KOPI OTENTIK', 34, 28);
      ctx.fillText('ROTI SRIKAYA', 34, 50);

      ctx.textAlign = 'center';
      ctx.fillStyle = ready ? '#8BF5CB' : '#CBB79C';
      ctx.font = '800 10.5px "Space Grotesk", "Segoe UI", sans-serif';
      ctx.fillText(ready ? 'SERET KE KANAN!' : 'Potong 4 tali dulu', board.w / 2, 72);
    }
    ctx.restore();
  }

  function drawForegroundParallaxAndFx(ctx, W, H, t) {
    const optFg = getMinigameArtImage('day1_banner', 'fg');
    const parX = snapPx(((mouse.x / W) - 0.5) * -18);

    // 1. Rising warm coffee steam drifting out of the open kopitiam doorway
    for (let i = 0; i < 6; i++) {
      const p = (((t * 0.45 + i * 0.17) % 1) + 1) % 1;
      const sx = snapPx(386 + (i % 3) * 24 + Math.sin(t * 2.5 + i) * 7);
      const sy = snapPx(276 - p * 68);
      ctx.fillStyle = `rgba(255, 248, 232, ${((1 - p) * 0.34).toFixed(2)})`;
      ctx.fillRect(sx, sy, 5, 5);
    }

    // 2. Scissor Slash Smear Arcs
    for (const sm of slashSmears) {
      const p = sm.life / sm.maxLife;
      ctx.save();
      ctx.translate(snapPx(sm.x), snapPx(sm.y));
      ctx.rotate(sm.ang);
      ctx.globalAlpha = p;
      ctx.fillStyle = '#FFF9EB';
      ctx.fillRect(-38, -3, 76, 6);
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(-26, -1, 52, 2);
      ctx.restore();
    }

    // 3. Foreground Silhouette Parallax (Indonesian utility poles, sagging wires & angsana leaves)
    ctx.save();
    ctx.translate(parX, 0);
    if (optFg) {
      ctx.drawImage(optFg, -18, 0, W + 36, H);
    } else {
      ctx.fillStyle = 'rgba(26, 17, 16, 0.82)';
      ctx.fillRect(-6, 0, 18, H);
      ctx.fillRect(W - 12, 0, 18, H);
      // Leafy angsana silhouette cluster upper-left & upper-right
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(6 + i * 16, -4 + (i % 2) * 8, 22, 16);
        ctx.fillRect(W - 104 + i * 16, -2 + (i % 2) * 9, 22, 16);
      }
      ctx.strokeStyle = 'rgba(30, 19, 18, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, 22);
      ctx.quadraticCurveTo(W / 2, 48 + Math.sin(t * 1.4) * 2, W - 8, 28);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Pixel Scissor / Grab Hand Cursor Indicator
    if (mouse.inside && !finishing) {
      const snapScale = scissorSnapT > 0 ? 1.25 : 1.0;
      ctx.save();
      ctx.translate(snapPx(mouse.x), snapPx(mouse.y));
      ctx.scale(snapScale, snapScale);
      drawMinigamePixelIcon(ctx, allCut() ? 'star' : 'scissors', 0, 0, 20);
      ctx.restore();
    }

    // 5. Short Warm Monochrome-Gold Impact Frame (ASFTU style!)
    if (impactFrameMs > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(36, 20, 14, 0.72)';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#FFF5DC';
      ctx.lineWidth = 8;
      ctx.strokeRect(14, 14, W - 28, H - 28);
      ctx.fillStyle = 'rgba(255, 241, 201, 0.25)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  // ============================================================
  // MAIN 60 FPS RENDER & ANIMATION LOOP
  // ============================================================

  function loop(ts) {
    if (ended) return;
    const rawDt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    if (impactFrameMs > 0) impactFrameMs = Math.max(0, impactFrameMs - rawDt * 1000);
    if (scissorSnapT > 0) scissorSnapT = Math.max(0, scissorSnapT - rawDt);

    const simDt = feel.step(rawDt);
    elapsed += simDt;

    if (!finishing) {
      timeLeft = Math.max(0, timeLeft - rawDt);
      if (timerEl) {
        timerEl.textContent = `${timeLeft.toFixed(1)}s`;
        if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
      }
      updateMinigameTimerBar(root, 'mg1-tbar', timeLeft, maxDuration, cfg.urgentSec);
      if (timeLeft <= 0) {
        triggerTimeoutLoss();
      }
    }

    if (allCut() && bannerFall < 305) {
      bannerFall += simDt * 450;
      bannerTilt += simDt * 0.58;
    }

    for (let i = slashSmears.length - 1; i >= 0; i--) {
      slashSmears[i].life -= rawDt;
      if (slashSmears[i].life <= 0) slashSmears.splice(i, 1);
    }

    // Smooth cinematic camera zoom when combo >= 3 or timer < 10s
    const targetZoom = combo >= 3 || timeLeft < 10 ? 1.045 : 1.0;
    camZoom += (targetZoom - camZoom) * Math.min(1, rawDt * 4.5);

    const criticalIntensity = timeLeft <= cfg.urgentSec ? 1 - Math.max(0, timeLeft) / Math.max(1, cfg.urgentSec) : 0;

    scene.render(elapsed, {
      feel,
      atmosphere: {
        godRays: true,
        dust: true,
        lanterns: [
          { x: 162, y: 92, r: 78, color: 'rgba(255, 202, 92, 0.36)', phase: 0 },
          { x: 658, y: 92, r: 78, color: 'rgba(255, 202, 92, 0.36)', phase: 1.5 }
        ],
        criticalIntensity
      },
      drawBg: (ctx, W, H, cache) => {
        ctx.save();
        if (camZoom > 1.001) {
          ctx.translate(W / 2, H / 2);
          ctx.scale(camZoom, camZoom);
          ctx.translate(-W / 2, -H / 2);
        }
        const optBg = getMinigameArtImage('day1_banner', 'bg');
        if (optBg) {
          ctx.drawImage(optBg, 0, 0, W, H);
        } else {
          const cached = cache.getOrBake('day1_facade_dawn_bg', W, H, (octx, ow, oh) => {
            drawShophouseFacadeBg(octx, ow, oh);
          });
          if (cached) ctx.drawImage(cached, 0, 0);
        }
        ctx.restore();
      },
      drawEntities: (ctx, W, H, t) => {
        ctx.save();
        if (camZoom > 1.001) {
          ctx.translate(W / 2, H / 2);
          ctx.scale(camZoom, camZoom);
          ctx.translate(-W / 2, -H / 2);
        }
        drawHeritageSignboardAndLanterns(ctx, t);
        drawChalkboardAndTarget(ctx, t);
        drawRivalBannerAndRopes(ctx, t);
        ctx.restore();
      },
      drawFg: (ctx, W, H, t) => {
        drawForegroundParallaxAndFx(ctx, W, H, t);
        if (combo >= 2) {
          drawDiegeticComboMeter(ctx, W - 82, 24, combo);
        }
      }
    });

    rafId = requestAnimationFrame(loop);
  }

  function endGame(won) {
    if (ended) return;
    ended = true;
    clearTimeout(finishTimeout);
    cancelAnimationFrame(rafId);
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('keydown', onKeyDown);
    }
    finish(won);
  }

  updateMinigameTimerBar(root, 'mg1-tbar', timeLeft, maxDuration, cfg.urgentSec);
  rafId = requestAnimationFrame(loop);
}
