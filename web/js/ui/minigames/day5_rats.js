// HARI 5: SERANGAN TIKUS GUDANG — Hi-Bit 3-Layer Night Pantry Pixel Art, Smear Broom, Impact Frame & Parallax

import { MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import {
  getIngredientIconUrl,
  getMinigameArtImage,
  getPortraitUrl
} from '../../render/pixelArtAtlas.js';
import { drawCustomFullBodySprite } from '../../render/spriteSheetEngine.js';
import {
  createGameFeelEngine,
  createThreeLayerScene,
  drawContactShadow,
  drawDiegeticComboMeter,
  drawOrderedDither,
  drawWarmPixelFrame,
  drawWoodGrainTexture,
  renderMinigamePixelIcon,
  snapPx,
  WARM_OUTLINE
} from '../../render/minigameVisualKit.js';
import {
  drawComicStarburst,
  drawOrbitingStars,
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
const CENTER_X = 410;
const CENTER_Y = 218;

export function runDay5Rats(root, finish) {
  const cfg = MINIGAME_BALANCE.day5_rats;
  const maxDuration = cfg.durationSec;
  let timeLeft = maxDuration;
  let pantryHp = cfg.initialHp;
  let swatted = 0;
  let combo = 0;
  let ended = false;
  let finishing = false;
  let finishTimeout = 0;
  let rafId = 0;
  let lastTs = 0;
  let elapsed = 0;
  let spawnAcc = 0;
  let lastHeartbeatSec = 999;

  // Dynamic camera zoom, cursor parallax, warm impact frame, broom state & steam
  let mouse = { x: CENTER_X + 90, y: CENTER_Y - 30, inside: false };
  let camZoom = 1.0;
  let impactFrameMs = 0;
  let impactAccent = '#FFD166';
  let broomWindupT = 0;
  let broomSwingT = 0;
  let palletHitT = 0;

  const rats = []; // { x, y, speed, phase, variant }
  const koRats = []; // { x, y, vx, vy, spin, life }
  const sweepSmears = []; // { x, y, ang, life, maxLife, hit }
  const thermosSteam = [];

  root.innerHTML = `
    <div class="mg-stage-shell mg-pixel-shell" id="mg5-stage">
      <div class="mg-header">
        <div>
          <span class="pixel-badge">MINIGAME HARI 5 • GUDANG MALAM 04:30</span>
          <h2 style="margin-top:6px;display:flex;align-items:center;gap:8px;">
            ${renderMinigamePixelIcon('broom', '', 22)} Pukul Mundur Serangan Tikus Gudang!
          </h2>
        </div>
        <div class="mg-timer-box">
          ${renderMinigameComboMeter('mg5-combo')}
          <span id="mg5-hp" class="pixel-badge gold">STOK AMAN: ${pantryHp}%</span>
          <div id="mg5-timer" class="mg-timer">${timeLeft.toFixed(1)}s</div>
        </div>
      </div>
      ${renderMinigameTimerBar('mg5-tbar', 'cyan')}

      <div class="mg-canvas-frame">
        <canvas id="mg5-canvas" class="mg-canvas mg-stage-canvas" width="${STAGE_W}" height="${STAGE_H}" style="cursor:none;"></canvas>
      </div>

      <div class="mg-stage-footer">
        <img src="${getPortraitUrl('awen')}" class="mg-res-portrait" style="width:40px;height:40px;" alt="Awen" />
        <div id="mg5-msg" class="mg-footer-msg">
          Klik tikus (atau tekan <strong>[SPASI]</strong> di posisi kursor) untuk mengayunkan <strong>sapu lidi</strong>! Lindungi palet kopi &amp; roti sampai waktu habis!
        </div>
        <div class="mg-key-hints mono">KLIK / [SPASI] AYUN SAPU • BERTAHAN ${maxDuration}S</div>
      </div>
    </div>
  `;

  const stageEl = root.querySelector('#mg5-stage');
  const canvas = root.querySelector('#mg5-canvas');
  const hpEl = root.querySelector('#mg5-hp');
  const timerEl = root.querySelector('#mg5-timer');
  const msgEl = root.querySelector('#mg5-msg');

  const scene = createThreeLayerScene(canvas, STAGE_W, STAGE_H, 'night');
  const feel = createGameFeelEngine();

  // Preload crisp Kopi & Roti icons for the central supply pallet
  const kopiArt = new Image();
  kopiArt.src = getIngredientIconUrl('kopi');
  const rotiArt = new Image();
  rotiArt.src = getIngredientIconUrl('roti');

  function spawnRat() {
    const edge = Math.floor(Math.random() * 4);
    let x = 0;
    let y = 0;
    if (edge === 0) { x = 44 + Math.random() * (STAGE_W - 88); y = 26; }
    else if (edge === 1) { x = STAGE_W - 24; y = 36 + Math.random() * (STAGE_H - 72); }
    else if (edge === 2) { x = 44 + Math.random() * (STAGE_W - 88); y = STAGE_H - 24; }
    else { x = 24; y = 36 + Math.random() * (STAGE_H - 72); }
    rats.push({
      x,
      y,
      speed: cfg.ratSpeedMin + Math.random() * cfg.ratSpeedRange,
      phase: Math.random() * 6,
      variant: Math.floor(Math.random() * 2)
    });
  }

  function applyPalletDamage(dmg) {
    if (ended || finishing) return;
    pantryHp = Math.max(0, pantryHp - dmg);
    palletHitT = 0.35;
    combo = 0;
    updateMinigameComboMeter(root, 'mg5-combo', combo);
    if (hpEl) {
      hpEl.textContent = `STOK AMAN: ${pantryHp}%`;
      if (pantryHp <= 40) hpEl.className = 'pixel-badge danger';
    }
    sfx.mgBuzz();
    feel.triggerDirectionalShake(9, 4, 0.24);
    feel.triggerSquash('pallet', 1.18, 0.82, 0.24);
    feel.spawnParticles(CENTER_X, CENTER_Y, 'bad', 12);
    feel.spawnFloatNumber(CENTER_X, CENTER_Y - 34, `-${dmg}% STOK!`, '#FFB0B0', { size: 15 });
    triggerStageShake(stageEl, 'hard');
    if (msgEl) {
      msgEl.innerHTML = `<strong class="text-danger">AWAS! Tikus menggerogoti karung bahan! Sisa stok aman ${pantryHp}%!</strong>`;
    }
    if (pantryHp <= 0) {
      triggerDefeat();
    }
  }

  function triggerVictory() {
    if (ended || finishing) return;
    finishing = true;
    sfx.mgSuccess(2);
    sfx.mgWhoosh(1);
    impactFrameMs = 68;
    impactAccent = '#52B788';
    feel.spawnParticles(CENTER_X, CENTER_Y, 'spark', 28);
    showMinigameOutcomeBanner(
      stageEl,
      true,
      'GUDANG AMAN TERKENDALI!',
      `${swatted} tikus K.O. terpental! Stok aman ${pantryHp}%!`
    );
    finishTimeout = setTimeout(() => {
      endGame(true, { headline: `${swatted} Tikus K.O. Terpental! Gudang Aman!` });
    }, 760);
  }

  function triggerDefeat() {
    if (ended || finishing) return;
    finishing = true;
    sfx.mgBuzz();
    feel.triggerDirectionalShake(12, 5, 0.32);
    triggerStageShake(stageEl, 'hard');
    showMinigameOutcomeBanner(
      stageEl,
      false,
      'STOK GUDANG JEBOL!',
      'Kawanan tikus merusak bahan baku sebelum subuh.'
    );
    finishTimeout = setTimeout(() => endGame(false), 640);
  }

  function swatAt(mx, my) {
    if (ended || finishing) return;
    broomWindupT = 0.08;

    const executeSwat = () => {
      if (ended || finishing) return;
      broomWindupT = 0;
      broomSwingT = 0.2;
      const swingAng = Math.atan2(my - CENTER_Y, mx - CENTER_X);

      let hitsNow = 0;
      for (let i = rats.length - 1; i >= 0; i--) {
        const rat = rats[i];
        if (Math.hypot(rat.x - mx, rat.y - my) < 62) {
          const ang = Math.atan2(rat.y - CENTER_Y, rat.x - CENTER_X);
          koRats.push({
            x: rat.x,
            y: rat.y,
            vx: Math.cos(ang) * 340,
            vy: Math.sin(ang) * 340 - 90,
            spin: 0,
            life: 0.62
          });
          rats.splice(i, 1);
          swatted++;
          hitsNow++;
        }
      }

      sweepSmears.push({ x: mx, y: my, ang: swingAng, life: 0.24, maxLife: 0.24, hit: hitsNow > 0 });

      if (hitsNow > 0) {
        combo += hitsNow;
        updateMinigameComboMeter(root, 'mg5-combo', combo);
        sfx.hit();
        sfx.mgCombo(combo);
        const isMulti = hitsNow >= 2;
        feel.triggerHitstop(isMulti ? 72 : 52);
        feel.triggerDirectionalShake(isMulti ? 11 : 7, -3, isMulti ? 0.24 : 0.16);
        feel.triggerSquash('pallet', 1.08, 0.94, 0.16);
        feel.spawnParticles(mx, my, 'spark', isMulti ? 18 : 11);
        feel.spawnParticles(mx, my, 'dust', 9);
        feel.spawnFloatNumber(
          mx,
          my - 20,
          isMulti ? `DOUBLE PLAK! x${hitsNow}` : combo >= 3 ? `PLAK! x${combo}` : 'PLAK!',
          isMulti ? '#FFF1C9' : '#FFD166',
          { size: isMulti ? 16 : 14 }
        );
        if (isMulti || combo % 5 === 0) {
          impactFrameMs = isMulti ? 68 : 54;
          impactAccent = isMulti ? '#FFD166' : '#52B788';
          spawnMinigameFloatPop(stageEl, isMulti ? `SAPU GANDA! x${hitsNow}` : `COMBO SAPU x${combo}!`, 'good');
        }
        if (msgEl) {
          msgEl.innerHTML = `<strong class="text-good">Tersapu bersih! ${swatted} tikus sudah K.O. — jaga terus palet tengah!</strong>`;
        }
      } else {
        sfx.mgWhoosh(-1);
        feel.spawnParticles(mx, my, 'dust', 5);
      }
    };

    // Short 35ms anticipation windup before broom sweeps through!
    feel.scheduleAnticipation(35, executeSwat);
    if (typeof window === 'undefined' || !window.requestAnimationFrame) executeSwat();
  }

  function getLogicalPoint(e) {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return null;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: ((e.clientX - r.left) / r.width) * STAGE_W,
      y: ((e.clientY - r.top) / r.height) * STAGE_H
    };
  }

  if (canvas) {
    canvas.onpointermove = (e) => {
      const p = getLogicalPoint(e);
      if (p) mouse = { x: p.x, y: p.y, inside: true };
    };
    canvas.onpointerleave = () => {
      mouse.inside = false;
    };
    canvas.onpointerdown = (e) => {
      if (ended || finishing) return;
      const p = getLogicalPoint(e);
      if (!p) return;
      mouse = { x: p.x, y: p.y, inside: true };
      swatAt(p.x, p.y);
    };

    // Deterministic test hooks
    canvas._day5Rats = rats;
    canvas._day5SwatAt = (x, y) => swatAt(x, y);
    canvas._day5DamagePallet = (dmg) => applyPalletDamage(dmg);
    canvas._day5SurviveWin = () => {
      timeLeft = 0;
      triggerVictory();
    };
    canvas._day5GetSwatted = () => swatted;
    canvas._day5GetHp = () => pantryHp;
  }

  const onKeyDown = (e) => {
    if (ended || finishing) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      swatAt(mouse.x, mouse.y);
    }
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKeyDown);
  }

  // ============================================================
  // 3-LAYER HI-BIT NIGHT PANTRY RENDERERS
  // ============================================================

  function drawNightPantryBg(ctx, W, H, cache) {
    const optBg = getMinigameArtImage('day5_rats', 'bg');
    if (optBg) {
      ctx.drawImage(optBg, 0, 0, W, H);
      return;
    }

    const baked = cache.getOrBake('day5_night_pantry_v1', W, H, (octx, ow, oh) => {
      // 1. Aged wooden pantry floorboards (night-tinted warm umber)
      drawWoodGrainTexture(octx, 0, 0, ow, oh, {
        base: '#2D2126',
        dark: '#1D1824',
        light: '#3E2D2C',
        plankH: 28
      });

      // 2. Perimeter brick/wood pantry wall shadow & ordered Bayer dithering
      drawOrderedDither(octx, 0, 0, ow, 38, '#141B2D', 0.45, 2);
      drawOrderedDither(octx, 0, oh - 32, ow, 32, '#141B2D', 0.45, 2);
      drawOrderedDither(octx, 0, 0, 38, oh, '#141B2D', 0.4, 2);
      drawOrderedDither(octx, ow - 38, 0, 38, oh, '#141B2D', 0.4, 2);

      // 3. Top pantry brick ledge + silver-blue moonlight ventilation grills
      octx.fillStyle = WARM_OUTLINE.night;
      octx.fillRect(0, 0, ow, 22);
      octx.fillStyle = '#243452';
      octx.fillRect(0, 0, ow, 18);
      for (const vx of [120, 620]) {
        octx.fillStyle = '#182238';
        octx.fillRect(vx, 3, 84, 14);
        octx.fillStyle = '#8CB8DE';
        octx.fillRect(vx + 4, 5, 76, 10);
        octx.fillStyle = '#243452';
        for (let gx = vx + 16; gx < vx + 78; gx += 16) octx.fillRect(gx, 5, 3, 10);
        // Subtle moonlight shaft on floor
        octx.fillStyle = 'rgba(140, 184, 222, 0.08)';
        octx.beginPath();
        octx.moveTo(vx + 4, 17);
        octx.lineTo(vx + 80, 17);
        octx.lineTo(vx + 114, 128);
        octx.lineTo(vx - 18, 128);
        octx.closePath();
        octx.fill();
      }

      // 4. Corner burlap coffee sacks & wooden crates (3-tone props)
      const drawCrate = (cx, cy, cw, ch) => {
        octx.fillStyle = WARM_OUTLINE.shadowCool;
        octx.fillRect(cx + 4, cy + 5, cw, ch);
        octx.fillStyle = WARM_OUTLINE.primary;
        octx.fillRect(cx, cy, cw, ch);
        octx.fillStyle = '#5C3A21';
        octx.fillRect(cx + 2, cy + 2, cw - 4, ch - 4);
        octx.fillStyle = '#7A4A28';
        octx.fillRect(cx + 4, cy + 4, cw - 8, 5);
        octx.fillStyle = '#3D2414';
        octx.fillRect(cx + 2, cy + snapPx(ch / 2), cw - 4, 2);
      };
      drawCrate(18, 36, 56, 44);
      drawCrate(746, 36, 56, 44);
      drawCrate(18, 344, 62, 48);
      drawCrate(740, 344, 62, 48);

      // 5. Steaming night-watch thermos sitting near top-left crate
      octx.fillStyle = WARM_OUTLINE.primary;
      octx.fillRect(82, 46, 16, 26);
      octx.fillStyle = '#B84A32';
      octx.fillRect(84, 52, 12, 18);
      octx.fillStyle = '#E8745B';
      octx.fillRect(85, 52, 4, 18);
      octx.fillStyle = '#D9A441';
      octx.fillRect(84, 48, 12, 4);

      // 6. Warm circular floor pool under center hanging yellow bulb
      const pool = octx.createRadialGradient(CENTER_X, CENTER_Y, 16, CENTER_X, CENTER_Y, 210);
      pool.addColorStop(0, 'rgba(255, 202, 92, 0.22)');
      pool.addColorStop(0.55, 'rgba(232, 136, 53, 0.08)');
      pool.addColorStop(1, 'rgba(24, 34, 56, 0)');
      octx.fillStyle = pool;
      octx.fillRect(CENTER_X - 210, CENTER_Y - 210, 420, 420);
    });

    if (baked) ctx.drawImage(baked, 0, 0);
  }

  function drawCenterPallet(ctx, t) {
    const sq = feel.sampleSquash('pallet');
    const pw = 168;
    const ph = 98;
    drawContactShadow(ctx, CENTER_X, CENTER_Y + 46, 94, 18, 'night');

    ctx.save();
    ctx.translate(CENTER_X, CENTER_Y);
    ctx.scale(sq.sx, sq.sy);

    // 3-tone wooden pallet slats with brass rim highlight
    drawWarmPixelFrame(ctx, -pw / 2, -ph / 2, pw, ph, {
      fill: '#5C3A21',
      border: WARM_OUTLINE.primary,
      bevel: pantryHp > 40 ? '#D9A441' : '#E85D5D',
      shadow: false
    });
    // Pallet wood planks
    for (let sy = -ph / 2 + 12; sy < ph / 2 - 8; sy += 18) {
      ctx.fillStyle = '#7A4A28';
      ctx.fillRect(-pw / 2 + 6, sy, pw - 12, 12);
      ctx.fillStyle = '#A86E3E';
      ctx.fillRect(-pw / 2 + 6, sy, pw - 12, 2);
      ctx.fillStyle = '#3E2414';
      ctx.fillRect(-pw / 2 + 6, sy + 10, pw - 12, 2);
    }

    // Protected Kopi & Roti icons sitting on pallet with contact shadows
    drawContactShadow(ctx, -36, 28, 28, 8, 'night');
    drawContactShadow(ctx, 36, 28, 28, 8, 'night');
    if (kopiArt.complete) ctx.drawImage(kopiArt, -68, -34, 64, 64);
    if (rotiArt.complete) ctx.drawImage(rotiArt, 4, -34, 64, 64);

    // Visual crate cracks if HP <= 50%
    if (pantryHp <= 50) {
      ctx.strokeStyle = '#2A1A14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-64, -34); ctx.lineTo(-48, -14); ctx.lineTo(-56, 4);
      ctx.moveTo(58, 26); ctx.lineTo(42, 10); ctx.lineTo(52, -8);
      ctx.stroke();
    }

    // Damage flash tint
    if (palletHitT > 0) {
      ctx.fillStyle = `rgba(201, 59, 59, ${(palletHitT * 1.1).toFixed(2)})`;
      ctx.fillRect(-pw / 2 + 4, -ph / 2 + 4, pw - 8, ph - 8);
    }

    // Crisp diegetic HP mini bar along bottom rim of pallet
    const barW = 128;
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(-barW / 2 - 2, ph / 2 - 14, barW + 4, 10);
    ctx.fillStyle = pantryHp > 40 ? '#52B788' : '#E85D5D';
    ctx.fillRect(-barW / 2, ph / 2 - 12, snapPx((barW * pantryHp) / 100), 6);
    ctx.fillStyle = '#FFF5DC';
    ctx.fillRect(-barW / 2, ph / 2 - 12, snapPx((barW * pantryHp) / 100), 2);

    ctx.restore();
  }

  function drawPixelRat3Tone(ctx, rx, ry, ang, isKo, spin, phase, variant, t) {
    const ix = snapPx(rx);
    const iy = snapPx(ry);

    if (!isKo) {
      drawContactShadow(ctx, ix, iy + 10, 16, 6, 'night');
    }

    ctx.save();
    ctx.translate(ix, iy);
    if (isKo) {
      ctx.rotate(spin);
    } else {
      const flipX = Math.cos(ang) < 0;
      const stepBob = Math.floor(t * 14 + phase) % 2 === 0 ? 0 : -2;
      ctx.translate(0, stepBob);
      if (flipX) ctx.scale(-1, 1);

      // Prefer custom sprite sheet if dropped into manifest.json
      const drewCustom = drawCustomFullBodySprite(ctx, 'rat', 0, 10, {
        state: 'run',
        walkPhase: t * 14 + phase,
        targetHeight: 28,
        flipX: false
      });
      if (drewCustom) {
        ctx.restore();
        return;
      }
    }

    // Stepped wriggling pink tail (3-tone pixel segments)
    const tailY = Math.floor(t * 16 + phase) % 2 === 0 ? -3 : 3;
    ctx.fillStyle = WARM_OUTLINE.night;
    ctx.fillRect(-26, tailY - 2, 14, 5);
    ctx.fillStyle = '#E8889F';
    ctx.fillRect(-25, tailY - 1, 12, 3);
    ctx.fillStyle = '#FFD0DC';
    ctx.fillRect(-23, tailY - 1, 6, 1);

    // 3-tone pixel rat body (warm night-grey or umber-brown variant + yellow bulb rim highlight)
    const baseCol = isKo ? '#E06D6D' : variant === 0 ? '#6E697A' : '#7A6358';
    const hiCol = isKo ? '#FFA8A8' : variant === 0 ? '#A29BB2' : '#A88D7D';
    const shCol = isKo ? '#9E3232' : variant === 0 ? '#433E4F' : '#4C3B34';

    ctx.fillStyle = WARM_OUTLINE.night;
    ctx.fillRect(-15, -10, 30, 18);
    ctx.fillStyle = baseCol;
    ctx.fillRect(-13, -8, 26, 14);
    ctx.fillStyle = hiCol;
    ctx.fillRect(-11, -8, 20, 4); // Overhead yellow bulb highlight
    ctx.fillStyle = shCol;
    ctx.fillRect(-13, 2, 26, 4);

    // Stepped little scurrying feet
    const footOff = Math.floor(t * 16 + phase) % 2 === 0 ? 2 : -2;
    ctx.fillStyle = '#E8889F';
    ctx.fillRect(-9 + footOff, 6, 5, 3);
    ctx.fillRect(4 - footOff, 6, 5, 3);

    // Rounded pixel ears (with inner pink)
    ctx.fillStyle = WARM_OUTLINE.night;
    ctx.fillRect(2, -14, 9, 8);
    ctx.fillStyle = baseCol;
    ctx.fillRect(3, -13, 7, 6);
    ctx.fillStyle = '#F7A8BA';
    ctx.fillRect(5, -12, 4, 4);

    // Snout, twitching pink nose & beady eyes (or X-eyes when K.O.)
    ctx.fillStyle = WARM_OUTLINE.night;
    ctx.fillRect(13, -5, 6, 9);
    ctx.fillStyle = hiCol;
    ctx.fillRect(13, -4, 4, 7);
    ctx.fillStyle = '#FB7185';
    ctx.fillRect(16, -2, 3, 4);
    if (isKo) {
      ctx.fillStyle = '#FFF5DC';
      ctx.fillRect(8, -5, 4, 4);
      ctx.fillStyle = '#C93B3B';
      ctx.fillRect(9, -4, 2, 2);
    } else {
      ctx.fillStyle = '#1D1D2E';
      ctx.fillRect(9, -5, 3, 3);
      ctx.fillStyle = '#FFF9DC';
      ctx.fillRect(10, -5, 1, 1);
    }

    ctx.restore();
  }

  function drawBroomCursor(ctx, mx, my) {
    const ix = snapPx(mx);
    const iy = snapPx(my);
    const rot = broomWindupT > 0 ? -0.45 : broomSwingT > 0 ? 0.55 : -0.15;

    ctx.save();
    ctx.translate(ix, iy);

    // Targeting ring on floor so player always sees exact hit radius
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.rotate(rot);
    // Bamboo broomstick handle (3-tone)
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(2, -46, 8, 42);
    ctx.fillStyle = '#A86E3E';
    ctx.fillRect(4, -44, 4, 38);
    ctx.fillStyle = '#E6B85C';
    ctx.fillRect(4, -44, 2, 38);
    // Crimson binding cord
    ctx.fillStyle = '#C93B3B';
    ctx.fillRect(-10, -8, 28, 6);
    // Sapu lidi straw fan (3-tone warm golden bristles)
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(-16, -2, 40, 22);
    ctx.fillStyle = '#D9A441';
    ctx.fillRect(-14, 0, 36, 18);
    ctx.fillStyle = '#F7D788';
    ctx.fillRect(-12, 0, 14, 16);
    ctx.fillStyle = '#7A4A28';
    for (let bx = -10; bx <= 18; bx += 6) {
      ctx.fillRect(bx, 2, 2, 16);
    }
    ctx.restore();
  }

  function drawForegroundParallax(ctx, W, H, t) {
    const px = ((mouse.x / W) - 0.5) * -16;
    const py = ((mouse.y / H) - 0.5) * -8;
    const optFg = getMinigameArtImage('day5_rats', 'fg');
    if (optFg) {
      ctx.drawImage(optFg, snapPx(px), snapPx(py), W, H);
      return;
    }

    const sway = Math.sin(t * 1.8) * 3;
    ctx.save();
    ctx.translate(snapPx(px), snapPx(py));
    // Overhead dark teak pantry rafters on left/right edges
    ctx.fillStyle = 'rgba(20, 16, 26, 0.84)';
    ctx.fillRect(-8, -8, 22, H + 16);
    ctx.fillRect(W - 14, -8, 22, H + 16);
    ctx.fillRect(-8, -8, W + 16, 14);
    // Hanging bulb cord swaying gently at top center
    ctx.fillStyle = '#1D1D2E';
    ctx.fillRect(snapPx(CENTER_X - 2 + sway * 0.5), 0, 4, 24);
    ctx.fillStyle = '#4A2B18';
    ctx.fillRect(snapPx(CENTER_X - 12 + sway * 0.5), 22, 24, 8);
    ctx.fillStyle = '#FFCA5C';
    ctx.fillRect(snapPx(CENTER_X - 6 + sway * 0.5), 30, 12, 6);
    ctx.restore();
  }

  function loop(ts) {
    if (ended) return;
    const rawDt = lastTs ? Math.min(0.06, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    const simDt = feel.step(rawDt);
    elapsed += simDt;

    if (impactFrameMs > 0) impactFrameMs = Math.max(0, impactFrameMs - rawDt * 1000);
    if (broomWindupT > 0) broomWindupT = Math.max(0, broomWindupT - rawDt);
    if (broomSwingT > 0) broomSwingT = Math.max(0, broomSwingT - rawDt);
    if (palletHitT > 0) palletHitT = Math.max(0, palletHitT - rawDt);

    if (!finishing) {
      timeLeft = Math.max(0, timeLeft - simDt);
      if (timerEl) {
        timerEl.textContent = `${timeLeft.toFixed(1)}s`;
        if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
      }
      updateMinigameTimerBar(root, 'mg5-tbar', timeLeft, maxDuration, cfg.urgentSec);

      // Heartbeat pulse once per second during urgent finale
      const wholeSec = Math.ceil(timeLeft);
      if (wholeSec > 0 && wholeSec <= cfg.urgentSec && wholeSec < lastHeartbeatSec) {
        lastHeartbeatSec = wholeSec;
        sfx.mgHeartbeat(1 - timeLeft / Math.max(1, cfg.urgentSec));
      }

      spawnAcc += simDt;
      if (spawnAcc >= cfg.spawnIntervalSec) {
        spawnAcc = 0;
        spawnRat();
      }

      for (let i = rats.length - 1; i >= 0; i--) {
        const rat = rats[i];
        const ang = Math.atan2(CENTER_Y - rat.y, CENTER_X - rat.x);
        rat.x += Math.cos(ang) * rat.speed * simDt;
        rat.y += Math.sin(ang) * rat.speed * simDt;
        if (Math.hypot(rat.x - CENTER_X, rat.y - CENTER_Y) < 64) {
          rats.splice(i, 1);
          applyPalletDamage(cfg.ratDamage);
          if (finishing) break;
        }
      }

      if (timeLeft <= 0 && !finishing) {
        triggerVictory();
      }
    }

    // Update flying KO rats, smear arcs & thermos steam
    for (let i = koRats.length - 1; i >= 0; i--) {
      const kr = koRats[i];
      kr.x += kr.vx * rawDt;
      kr.y += kr.vy * rawDt;
      kr.spin += rawDt * 18;
      kr.life -= rawDt;
      if (kr.life <= 0) koRats.splice(i, 1);
    }
    for (let i = sweepSmears.length - 1; i >= 0; i--) {
      sweepSmears[i].life -= rawDt;
      if (sweepSmears[i].life <= 0) sweepSmears.splice(i, 1);
    }
    if (Math.random() < simDt * 4) {
      thermosSteam.push({ x: 88 + Math.random() * 6, y: 44, vx: 2 + Math.random() * 4, vy: -12 - Math.random() * 6, life: 1 });
    }
    for (let i = thermosSteam.length - 1; i >= 0; i--) {
      const sp = thermosSteam[i];
      sp.life -= simDt * 1.1;
      sp.x += sp.vx * simDt;
      sp.y += sp.vy * simDt;
      if (sp.life <= 0) thermosSteam.splice(i, 1);
    }

    // Smooth camera zoom when combo >= 3 or timeLeft < 10s
    const targetZoom = combo >= 3 || timeLeft < 10 ? 1.045 : 1.0;
    camZoom += (targetZoom - camZoom) * Math.min(1, rawDt * 5.0);

    const criticalIntensity = timeLeft <= cfg.urgentSec || pantryHp <= 40
      ? Math.max(
          timeLeft <= cfg.urgentSec ? 1 - Math.max(0, timeLeft) / Math.max(1, cfg.urgentSec) : 0,
          pantryHp <= 40 ? 0.55 : 0
        )
      : 0;

    scene.render(elapsed, {
      feel,
      atmosphere: {
        dust: true,
        bokeh: true,
        lanterns: [
          { x: CENTER_X, y: CENTER_Y - 10, r: 190, color: 'rgba(255, 202, 92, 0.28)', phase: 0.3 }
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
        drawNightPantryBg(ctx, W, H, cache);
        for (const sp of thermosSteam) {
          ctx.fillStyle = `rgba(232, 240, 255, ${(sp.life * 0.42).toFixed(2)})`;
          ctx.fillRect(snapPx(sp.x), snapPx(sp.y), 3, 3);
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

        drawCenterPallet(ctx, t);

        // Scurrying rats sorted slightly by Y for clean 3/4 overlap
        for (const rat of rats) {
          const ang = Math.atan2(CENTER_Y - rat.y, CENTER_X - rat.x);
          drawPixelRat3Tone(ctx, rat.x, rat.y, ang, false, 0, rat.phase, rat.variant, t);
        }

        // Flying KO rats with dizzy stars
        for (const kr of koRats) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, kr.life * 1.8);
          drawPixelRat3Tone(ctx, kr.x, kr.y, 0, true, kr.spin, 0, 0, t);
          drawOrbitingStars(ctx, kr.x, kr.y - 16, 16, 6, t, 2);
          ctx.restore();
        }

        // Curved Sapu Lidi Smear Arcs
        for (const sm of sweepSmears) {
          const r = Math.max(0, sm.life / sm.maxLife);
          ctx.save();
          ctx.globalAlpha = r;
          ctx.strokeStyle = sm.hit ? '#FFD166' : 'rgba(244, 231, 203, 0.55)';
          ctx.lineWidth = sm.hit ? 7 * r : 4 * r;
          ctx.beginPath();
          ctx.arc(snapPx(sm.x), snapPx(sm.y), 36 + (1 - r) * 16, sm.ang - 1.1, sm.ang + 0.9);
          ctx.stroke();
          if (sm.hit) {
            drawComicStarburst(ctx, sm.x, sm.y, 26 * (1.15 - r * 0.35), 11, 7, 'rgba(255, 224, 102, 0.52)', '#FFD166');
          }
          ctx.restore();
        }

        ctx.restore();
      },
      drawFg: (ctx, W, H, t) => {
        drawForegroundParallax(ctx, W, H, t);
        if (mouse.inside && !finishing) {
          drawBroomCursor(ctx, mouse.x, mouse.y);
        }
        if (combo >= 2) {
          drawDiegeticComboMeter(ctx, 96, 36, combo);
        }
        // Short warm monochrome-accent impact frame on multi-hit or combo milestone
        if (impactFrameMs > 0) {
          const alpha = Math.min(0.82, impactFrameMs / 70);
          ctx.save();
          ctx.fillStyle = `rgba(28, 22, 34, ${(alpha * 0.68).toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = `rgba(255, 245, 220, ${(alpha * 0.84).toFixed(2)})`;
          ctx.fillRect(0, snapPx(H * 0.4), W, snapPx(H * 0.2));
          ctx.fillStyle = impactAccent;
          ctx.fillRect(0, snapPx(H * 0.4) - 4, W, 4);
          ctx.fillRect(0, snapPx(H * 0.6), W, 4);
          ctx.restore();
        }
      }
    });

    rafId = requestAnimationFrame(loop);
  }

  function endGame(won, payload) {
    if (ended) return;
    ended = true;
    clearTimeout(finishTimeout);
    cancelAnimationFrame(rafId);
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('keydown', onKeyDown);
    }
    finish(won, payload);
  }

  updateMinigameTimerBar(root, 'mg5-tbar', timeLeft, maxDuration, cfg.urgentSec);
  rafId = requestAnimationFrame(loop);
}
