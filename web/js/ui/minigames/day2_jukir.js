// HARI 2: SERBUAN ROMPI ORANYE — Hi-Bit 3-Layer Pixel Street Parking, 3-Tone Vehicles, Smear Bonk & Impact Frame

import { MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import { drawAnimeSparkleStar, drawAnimeSpeedLines } from '../../render/animeFx.js';
import { getMinigameArtImage, getPortraitUrl } from '../../render/pixelArtAtlas.js';
import { drawCustomFullBodySprite } from '../../render/spriteSheetEngine.js';
import {
  createGameFeelEngine,
  createThreeLayerScene,
  drawContactShadow,
  drawDiegeticComboMeter,
  drawMinigamePixelIcon,
  drawOrderedDither,
  drawWetAsphaltTexture,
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

const VEH_PALETTES = [
  { hi: '#7DD3FC', mid: '#38BDF8', lo: '#1D6A96' },
  { hi: '#FDE08D', mid: '#E6A938', lo: '#9A6316' },
  { hi: '#D8B4FE', mid: '#9B6BD1', lo: '#5B348A' },
  { hi: '#FCA5A5', mid: '#D44C4C', lo: '#842222' },
  { hi: '#86EFAC', mid: '#2E8B6A', lo: '#1A523E' },
  { hi: '#CBD5E1', mid: '#6E7F94', lo: '#3B4859' },
  { hi: '#F9A8D4', mid: '#C94B82', lo: '#7E244D' },
  { hi: '#FEF08A', mid: '#D4A024', lo: '#855D0D' },
  { hi: '#99F6E4', mid: '#2BA393', lo: '#176258' }
];

export function runDay2Jukir(root, finish) {
  const cfg = MINIGAME_BALANCE.day2_jukir;
  const maxDuration = cfg.durationSec;
  let timeLeft = maxDuration;
  let score = 0;
  let combo = 0;
  const target = cfg.targetHits;
  let ended = false;
  let finishing = false;
  let finishTimeout = 0;
  let rafId = 0;
  let lastTs = 0;
  let elapsed = 0;
  let spawnTimer = 0.25;

  let mouse = { x: STAGE_W / 2, y: STAGE_H / 2, inside: false };
  let camZoom = 1.0;
  let impactFrameMs = 0;
  const bonkSmears = []; // { x, y, life, maxLife, good }
  const exhaustPuffs = [];

  // 9 Parking Spots in 3x3 street rows
  const spots = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      spots.push({
        idx,
        x: 164 + c * 246,
        y: 146 + r * 120,
        vehType: idx % 2 === 0 ? 'scooter' : 'car',
        pal: VEH_PALETTES[idx],
        entity: null // { kind: 'jukir'|'citizen', citizenId: 'engkong'|'ojol', pop: 0..1, state: 'up'|'hit'|'down', timer, hitAnim }
      });
    }
  }

  root.innerHTML = `
    <div class="mg-stage-shell mg-pixel-shell" id="mg2-stage">
      <div class="mg-header">
        <div>
          <span class="pixel-badge">MINIGAME HARI 2 • SUBUH 05:30</span>
          <h2 style="margin-top:6px;display:flex;align-items:center;gap:8px;">
            ${renderMinigamePixelIcon('whistle', '', 22)} Tepok Jukir Pungli Rompi Oranye!
          </h2>
        </div>
        <div class="mg-timer-box">
          ${renderMinigameComboMeter('mg2-combo')}
          <span id="mg2-score" class="pixel-badge gold">TEPOKAN: 0 / ${target}</span>
          <div id="mg2-timer" class="mg-timer">${timeLeft.toFixed(1)}s</div>
        </div>
      </div>
      ${renderMinigameTimerBar('mg2-tbar', 'gold')}

      <div class="mg-canvas-frame">
        <canvas id="mg2-canvas" class="mg-canvas mg-stage-canvas" width="${STAGE_W}" height="${STAGE_H}"></canvas>
      </div>

      <div class="mg-stage-footer">
        <img src="${getPortraitUrl('awen')}" class="mg-res-portrait" style="width:40px;height:40px;" alt="Awen" />
        <div id="mg2-msg" class="mg-footer-msg">
          Tepok <strong>${target} Jukir Rompi Oranye</strong> yang mengintip di balik kendaraan! Jangan sampai menepok Engkong atau Ojol (penalti -${cfg.citizenScorePenalty})!
        </div>
        <div class="mg-key-hints mono">KLIK / [1-9] TEPOK PETAK</div>
      </div>
    </div>
  `;

  const stageEl = root.querySelector('#mg2-stage');
  const canvas = root.querySelector('#mg2-canvas');
  const scoreEl = root.querySelector('#mg2-score');
  const timerEl = root.querySelector('#mg2-timer');
  const msgEl = root.querySelector('#mg2-msg');

  const scene = createThreeLayerScene(canvas, STAGE_W, STAGE_H, 'dawn');
  const feel = createGameFeelEngine();

  function whackSpot(sp) {
    if (!sp || ended || finishing) return false;
    const ent = sp.entity;
    if (!ent || ent.state !== 'up') return false;
    const headY = sp.y - 16 - ent.pop * 46;

    const executeBonk = () => {
      if (ended || finishing || !sp.entity || sp.entity.state !== 'up') return;
      if (ent.kind === 'jukir') {
        ent.state = 'hit';
        ent.hitAnim = 0.58;
        score++;
        combo++;
        updateMinigameComboMeter(root, 'mg2-combo', combo);
        if (scoreEl) scoreEl.textContent = `TEPOKAN: ${score} / ${target}`;

        const isBigHit = combo >= 3 || score >= target;
        sfx.mgWhoosh(1);
        sfx.hit();
        sfx.mgCombo(combo);
        if (isBigHit) impactFrameMs = 55;

        feel.triggerHitstop(isBigHit ? 70 : 55);
        feel.triggerDirectionalShake(isBigHit ? 10 : 7, 4, 0.2);
        feel.triggerSquash(`veh_${sp.idx}`, 1.16, 0.86, 0.22);
        feel.spawnParticles(sp.x, headY, 'spark', 16);
        feel.spawnParticles(sp.x, headY, 'paper', 8);
        feel.spawnFloatNumber(sp.x, headY - 16, combo >= 3 ? `PLAK! x${combo}` : 'PLAK!', '#FFD166', { size: 15 });
        bonkSmears.push({ x: sp.x, y: headY, life: 0.2, maxLife: 0.2, good: true });

        if (msgEl) {
          msgEl.innerHTML = `<strong class="text-good">TELAK! Jukir pungli kocar-kacir! (${score}/${target})</strong>`;
        }
        if (score >= target) {
          finishing = true;
          sfx.mgSuccess(2);
          showMinigameOutcomeBanner(stageEl, true, 'PARKIRAN BERSIH DARI PUNGLI!', 'Pelanggan bebas parkir aman di depan Hok Seng!');
          finishTimeout = setTimeout(() => endGame(true), 620);
        }
      } else {
        ent.state = 'hit';
        ent.hitAnim = 0.48;
        score = Math.max(0, score - cfg.citizenScorePenalty);
        combo = 0;
        updateMinigameComboMeter(root, 'mg2-combo', combo);
        if (scoreEl) scoreEl.textContent = `TEPOKAN: ${score} / ${target}`;

        sfx.mgBuzz();
        feel.triggerDirectionalShake(9, 2, 0.22);
        feel.triggerSquash(`veh_${sp.idx}`, 0.9, 1.12, 0.2);
        feel.spawnParticles(sp.x, headY, 'bad', 12);
        feel.spawnFloatNumber(sp.x, headY - 16, `MAAF PAK! -${cfg.citizenScorePenalty}`, '#FFB0B0', { size: 14 });
        bonkSmears.push({ x: sp.x, y: headY, life: 0.2, maxLife: 0.2, good: false });
        triggerStageShake(stageEl, 'hard');
        spawnMinigameFloatPop(stageEl, `SALAH TEPOK WARGA! -${cfg.citizenScorePenalty}`, 'bad');
        if (msgEl) {
          msgEl.innerHTML = `<strong class="text-danger">Aduh, itu warga/pelanggan setia! Fokus ke rompi oranye!</strong>`;
        }
      }
    };

    // Short 35ms anticipation windup before rolled newspaper slams!
    feel.scheduleAnticipation(35, executeBonk);
    if (typeof window === 'undefined' || !window.requestAnimationFrame) executeBonk();
    return true;
  }

  function triggerTimeoutLoss() {
    if (ended || finishing) return;
    finishing = true;
    sfx.mgBuzz();
    feel.triggerDirectionalShake(10, 4, 0.28);
    triggerStageShake(stageEl, 'hard');
    showMinigameOutcomeBanner(stageEl, false, 'JUKIR PUNGLI MASIH BERCOKOL!', `Baru ${score}/${target} jukir yang berhasil diusir.`);
    finishTimeout = setTimeout(() => endGame(false), 620);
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

  if (canvas) {
    canvas.onpointermove = (e) => {
      const p = getPos(e);
      if (p) mouse = { x: p.x, y: p.y, inside: true };
    };
    canvas.onpointerleave = () => {
      mouse.inside = false;
    };
    canvas.onpointerdown = (e) => {
      if (ended || finishing) return;
      const p = getPos(e);
      if (!p) return;
      mouse = { x: p.x, y: p.y, inside: true };
      for (const sp of spots) {
        const ent = sp.entity;
        if (!ent || ent.state !== 'up') continue;
        const headY = sp.y - 16 - ent.pop * 46;
        if (Math.hypot(p.x - sp.x, p.y - headY) < 60) {
          whackSpot(sp);
          return;
        }
      }
      // Missed empty asphalt
      sfx.mgWhoosh(-1);
      feel.spawnParticles(p.x, p.y, 'dust', 5);
    };

    // Clean deterministic test hooks
    canvas._day2Spots = spots;
    canvas._day2WhackSpot = (idx) => whackSpot(spots[idx]);
    canvas._day2Expire = () => {
      timeLeft = 0;
      triggerTimeoutLoss();
    };
  }

  const onKeyDown = (e) => {
    if (ended || finishing) return;
    if (e.key >= '1' && e.key <= '9') {
      e.preventDefault();
      whackSpot(spots[Number(e.key) - 1]);
    }
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKeyDown);
  }

  // ============================================================
  // 3-TONE VEHICLES, SPRITESHEET / PIXEL CHARACTERS & PARALLAX
  // ============================================================

  function drawParkingLotBg(ctx, W, H) {
    // Upper kopitiam facade strip & dawn glow
    ctx.fillStyle = '#3B2822';
    ctx.fillRect(0, 0, W, 62);
    ctx.fillStyle = '#B84A32';
    ctx.fillRect(0, 0, W, 18);
    ctx.fillStyle = '#E8D5AE';
    ctx.fillRect(0, 18, W, 38);
    for (let wx = 40; wx < W - 40; wx += 116) {
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(wx, 22, 64, 30);
      ctx.fillStyle = '#FFCA5C';
      ctx.fillRect(wx + 3, 25, 58, 24);
      ctx.fillStyle = '#246E54';
      ctx.fillRect(wx - 4, 22, 5, 30);
      ctx.fillRect(wx + 63, 22, 5, 30);
    }
    ctx.fillStyle = '#7A6B62';
    ctx.fillRect(0, 56, W, 16);
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(0, 70, W, 4);

    // Wet dawn asphalt parking bays
    drawWetAsphaltTexture(ctx, 0, 74, W, H - 74, { base: '#2D2534', wet: '#1E2D47' });

    // Faded chalk parking lines with ordered dither wear
    ctx.fillStyle = 'rgba(244, 231, 203, 0.34)';
    for (const ly of [186, 306]) {
      for (let lx = 36; lx < W - 44; lx += 28) {
        ctx.fillRect(lx, ly, 16, 4);
      }
    }
    for (const lx of [286, 532]) {
      for (let ly = 96; ly < H - 20; ly += 22) {
        ctx.fillRect(lx, ly, 3, 12);
      }
    }
    drawOrderedDither(ctx, 0, H - 26, W, 26, WARM_OUTLINE.primary, 0.42, 2);
  }

  function drawVehicle3Tone(ctx, sp, t) {
    const sq = feel.sampleSquash(`veh_${sp.idx}`);
    const p = sp.pal;
    ctx.save();
    ctx.translate(snapPx(sp.x), snapPx(sp.y));
    ctx.scale(sq.sx, sq.sy);

    drawContactShadow(ctx, 0, 26, sp.vehType === 'car' ? 58 : 38, 11, 'dawn');

    if (sp.vehType === 'car') {
      // 3-Tone Retro Indonesian Sedan (Roof highlight + Midtone body + Deep lower shadow)
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-56, -4, 112, 32);
      ctx.fillRect(-38, -22, 76, 22);
      // Lower shadow & midtone body
      ctx.fillStyle = p.lo;
      ctx.fillRect(-54, 12, 108, 14);
      ctx.fillStyle = p.mid;
      ctx.fillRect(-54, -2, 108, 16);
      ctx.fillStyle = p.hi;
      ctx.fillRect(-52, -1, 104, 4);
      // Cabin roof 3-tone
      ctx.fillStyle = p.mid;
      ctx.fillRect(-36, -20, 72, 18);
      ctx.fillStyle = p.hi;
      ctx.fillRect(-34, -19, 68, 5);
      // Side mirrors
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-44, -8, 8, 6);
      ctx.fillRect(36, -8, 8, 6);
      // Dithered reflective windshield
      ctx.fillStyle = '#7FB9DB';
      ctx.fillRect(-29, -15, 58, 12);
      ctx.fillStyle = '#DDF4FF';
      ctx.fillRect(-27, -14, 18, 4);
      // Chrome grille, license plate & warm glowing headlights
      ctx.fillStyle = '#2A1A14';
      ctx.fillRect(-16, 12, 32, 10);
      ctx.fillStyle = '#FFF9EB';
      ctx.fillRect(-12, 14, 24, 6);
      ctx.fillStyle = '#FFE08A';
      ctx.fillRect(-48, 8, 14, 8);
      ctx.fillRect(34, 8, 14, 8);
      // Tires
      ctx.fillStyle = '#1D1D2E';
      ctx.fillRect(-48, 24, 16, 6);
      ctx.fillRect(32, 24, 16, 6);
    } else {
      // 3-Tone Classic Nusantara Scooter Front Shield + Mirrors + Headlight!
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-34, -10, 68, 36);
      ctx.fillStyle = p.lo;
      ctx.fillRect(-32, 10, 64, 14);
      ctx.fillStyle = p.mid;
      ctx.fillRect(-32, -8, 64, 20);
      ctx.fillStyle = p.hi;
      ctx.fillRect(-28, -6, 56, 5);
      // Front mudguard & tire
      ctx.fillStyle = '#1D1D2E';
      ctx.fillRect(-8, 18, 16, 12);
      // Handlebar & rearview mirrors
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-40, -17, 80, 8);
      ctx.fillStyle = '#53464E';
      ctx.fillRect(-38, -15, 76, 4);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-32, -26, 10, 6);
      ctx.fillRect(22, -26, 10, 6);
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-28, -20, 2, 5);
      ctx.fillRect(26, -20, 2, 5);
      // Warm round headlamp
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.beginPath();
      ctx.arc(0, -13, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFE680';
      ctx.beginPath();
      ctx.arc(0, -13, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(-3, -16, 4, 3);
    }

    // Subtle key shortcut number [1..9] painted on parking bay curb
    ctx.fillStyle = 'rgba(26, 17, 14, 0.78)';
    ctx.fillRect(sp.vehType === 'car' ? 38 : 20, 14, 16, 14);
    ctx.fillStyle = '#FAD4A6';
    ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${sp.idx + 1}`, sp.vehType === 'car' ? 46 : 28, 25);

    // Subtle headlight glow onto wet asphalt
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const hg = ctx.createRadialGradient(0, 14, 4, 0, 22, 42);
    hg.addColorStop(0, `rgba(255, 224, 130, ${(0.18 + Math.sin(t * 3 + sp.idx) * 0.04).toFixed(2)})`);
    hg.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = hg;
    ctx.fillRect(-44, -8, 88, 52);
    ctx.restore();

    ctx.restore();
  }

  function drawPeekingCharacter(ctx, sp, ent, t) {
    const isHit = ent.state === 'hit';
    const isJukir = ent.kind === 'jukir';
    const recoilX = isHit ? Math.sin(ent.hitAnim * 42) * 8 : 0;
    const elasticPop = ent.state === 'up' ? Math.sin(Math.min(1, ent.pop) * Math.PI * 0.5) : ent.pop;
    const sqX = isHit ? 1.26 : 1 + (1 - elasticPop) * 0.12;
    const sqY = isHit ? 0.72 : 1 - (1 - elasticPop) * 0.1;
    const charY = sp.y - 6 - elasticPop * 42 + (isHit ? 10 : 0);
    const breathY = isHit ? 0 : snapPx(Math.sin(t * 6 + sp.idx) * 1.5);

    ctx.save();
    ctx.translate(snapPx(sp.x + recoilX), snapPx(charY + breathY));
    ctx.scale(sqX, sqY);
    if (isHit) ctx.rotate(0.22);

    // 1. Prefer studio spriteSheetEngine full-body sprite automatically if loaded in manifest.json!
    const charId = isJukir ? 'jukir' : ent.citizenId;
    const drewSprite = drawCustomFullBodySprite(ctx, charId, 0, 26, {
      targetHeight: 68,
      walkPhase: isHit ? 0 : t * 4,
      t
    });

    if (!drewSprite) {
      // 2. Handcrafted 3-Tone Pixel Art Half-Body Character (warm #2A1A14 outline!)
      // Shoulders & Torso
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-20, -2, 40, 32);
      if (isJukir) {
        // Iconic Blazing Orange Reflective Vest + High-Vis Stripes + Whistle!
        ctx.fillStyle = '#D9531E';
        ctx.fillRect(-18, 0, 36, 28);
        ctx.fillStyle = '#FF7E2E';
        ctx.fillRect(-16, 1, 32, 8);
        // Reflective neon-cream safety stripes
        const blinkStripe = Math.sin(t * 10 + sp.idx) > 0 ? '#FFF9C4' : '#FFD166';
        ctx.fillStyle = blinkStripe;
        ctx.fillRect(-18, 12, 36, 4);
        ctx.fillRect(-12, 0, 4, 28);
        ctx.fillRect(8, 0, 4, 28);
      } else if (ent.citizenId === 'ojol') {
        ctx.fillStyle = '#1E7A45';
        ctx.fillRect(-18, 0, 36, 28);
        ctx.fillStyle = '#38B86A';
        ctx.fillRect(-16, 1, 32, 7);
        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(-2, 0, 4, 28);
      } else {
        // Engkong batik cream shirt
        ctx.fillStyle = '#E8D5AE';
        ctx.fillRect(-18, 0, 36, 28);
        ctx.fillStyle = '#A86E3E';
        ctx.fillRect(-14, 6, 8, 4);
        ctx.fillRect(4, 14, 10, 4);
      }

      // Head (3-tone warm skin shading)
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-15, -30, 30, 30);
      ctx.fillStyle = '#D9A179';
      ctx.fillRect(-13, -10, 26, 8);
      ctx.fillStyle = '#F2C6A0';
      ctx.fillRect(-13, -26, 26, 18);
      ctx.fillStyle = '#FBE0C4';
      ctx.fillRect(-11, -25, 20, 5);

      // Headgear
      if (isJukir) {
        // Slanted trucker cap + whistle in mouth!
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(-17, -34, 36, 11);
        ctx.fillStyle = '#C93B3B';
        ctx.fillRect(-15, -32, 30, 7);
        ctx.fillStyle = '#FF7E2E';
        ctx.fillRect(6, -26, 14, 4);
        // Whistle
        ctx.fillStyle = '#FFD166';
        ctx.fillRect(4, -9, 10, 5);
      } else if (ent.citizenId === 'ojol') {
        // Green Ojol Helmet + Visor
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(-17, -35, 34, 16);
        ctx.fillStyle = '#248F52';
        ctx.fillRect(-15, -33, 30, 12);
        ctx.fillStyle = '#52D68A';
        ctx.fillRect(-12, -31, 20, 4);
        ctx.fillStyle = '#1D1D2E';
        ctx.fillRect(-12, -23, 24, 5);
      } else {
        // Engkong silver hair + glasses + friendly mustache
        ctx.fillStyle = '#D8DEE3';
        ctx.fillRect(-14, -31, 28, 8);
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(-11, -18, 9, 6);
        ctx.fillRect(2, -18, 9, 6);
        ctx.fillStyle = '#BAE6FD';
        ctx.fillRect(-9, -17, 5, 4);
        ctx.fillRect(4, -17, 5, 4);
        ctx.fillStyle = '#E5E7EB';
        ctx.fillRect(-7, -9, 14, 4);
      }

      // Expressive Eyes (X_X when bonked!)
      ctx.fillStyle = WARM_OUTLINE.primary;
      if (isHit) {
        ctx.fillRect(-8, -18, 5, 2);
        ctx.fillRect(3, -18, 5, 2);
      } else {
        const glance = snapPx(Math.sin(t * 4 + sp.idx));
        ctx.fillRect(-7 + glance, -18, 3, 4);
        ctx.fillRect(4 + glance, -18, 3, 4);
      }
    }

    // Crisp role nameplate tag above character
    ctx.fillStyle = isJukir ? '#C93B3B' : '#1E6B52';
    ctx.fillRect(-28, -48, 56, 14);
    ctx.strokeStyle = isJukir ? '#FFD166' : '#8BF5CB';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-28, -48, 56, 14);
    ctx.fillStyle = '#FFFDF5';
    ctx.font = '800 9.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(isJukir ? 'PUNGLI!' : 'WARGA', 0, -38);

    // Dizzy Orbiting Pixel Stars when bonked!
    if (isHit) {
      for (let i = 0; i < 3; i++) {
        const a = t * 9 + (i * Math.PI * 2) / 3;
        drawAnimeSparkleStar(ctx, Math.cos(a) * 24, -34 + Math.sin(a) * 8, 7, '#FFF1C9', '#F5B841');
      }
    }

    ctx.restore();
  }

  function drawForegroundParallaxAndBonks(ctx, W, H, t) {
    const optFg = getMinigameArtImage('day2_jukir', 'fg');
    const parX = snapPx(((mouse.x / W) - 0.5) * -16);

    // 1. Rolled "Warta Pecinan" Newspaper Smear Arcs on bonk!
    for (const sm of bonkSmears) {
      const p = sm.life / sm.maxLife;
      ctx.save();
      ctx.translate(snapPx(sm.x), snapPx(sm.y));
      ctx.globalAlpha = p;
      ctx.rotate(-0.4 + (1 - p) * 0.9);
      ctx.fillStyle = sm.good ? '#FFF1C9' : '#FCA5A5';
      ctx.fillRect(-44, -8, 88, 16);
      ctx.fillStyle = sm.good ? '#F5B841' : '#EF4444';
      ctx.fillRect(-34, -3, 68, 6);
      ctx.restore();
    }

    // 2. Subtle Foreground Silhouette Parallax (streetlamp, overhead wires, angsana leaves)
    ctx.save();
    ctx.translate(parX, 0);
    if (optFg) {
      ctx.drawImage(optFg, -16, 0, W + 32, H);
    } else {
      ctx.fillStyle = 'rgba(24, 16, 18, 0.78)';
      ctx.fillRect(-4, 0, 14, H);
      ctx.fillRect(W - 10, 0, 14, H);
      ctx.strokeStyle = 'rgba(28, 18, 22, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, 18);
      ctx.quadraticCurveTo(W / 2, 42 + Math.sin(t * 1.5) * 2, W - 8, 22);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Brief Warm Monochrome-Gold Impact Frame on high combo / final hit
    if (impactFrameMs > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(34, 18, 12, 0.66)';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 8;
      ctx.strokeRect(12, 12, W - 24, H - 24);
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
    const simDt = feel.step(rawDt);
    elapsed += simDt;

    if (!finishing) {
      timeLeft = Math.max(0, timeLeft - rawDt);
      if (timerEl) {
        timerEl.textContent = `${timeLeft.toFixed(1)}s`;
        if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
      }
      updateMinigameTimerBar(root, 'mg2-tbar', timeLeft, maxDuration, cfg.urgentSec);
      if (timeLeft <= 0) {
        triggerTimeoutLoss();
      }
    }

    // Spawn Jukir or Citizen
    spawnTimer -= simDt;
    if (spawnTimer <= 0 && !ended && !finishing) {
      spawnTimer = cfg.spawnIntervalSec;
      const empty = spots.filter((s) => !s.entity);
      if (empty.length > 0) {
        const pick = empty[Math.floor(Math.random() * empty.length)];
        const isJukir = Math.random() < cfg.jukirChance;
        pick.entity = {
          kind: isJukir ? 'jukir' : 'citizen',
          citizenId: Math.random() < 0.5 ? 'engkong' : 'ojol',
          pop: 0,
          state: 'up',
          timer: isJukir ? cfg.jukirStaySec : cfg.citizenStaySec,
          hitAnim: 0
        };
      }
    }

    // Update entities & scooter exhaust
    for (const sp of spots) {
      const ent = sp.entity;
      if (ent) {
        if (ent.state === 'up') {
          ent.pop = Math.min(1, ent.pop + simDt * 7.8);
          ent.timer -= simDt;
          if (ent.timer <= 0) ent.state = 'down';
        } else if (ent.state === 'down') {
          ent.pop = Math.max(0, ent.pop - simDt * 7.8);
          if (ent.pop <= 0) sp.entity = null;
        } else if (ent.state === 'hit') {
          ent.hitAnim -= rawDt;
          if (ent.hitAnim <= 0) sp.entity = null;
        }
      }
      if (sp.vehType === 'scooter' && Math.random() < simDt * 1.8) {
        exhaustPuffs.push({ x: sp.x + 28, y: sp.y + 18, vy: -14, life: 0.7 });
      }
    }

    for (let i = bonkSmears.length - 1; i >= 0; i--) {
      bonkSmears[i].life -= rawDt;
      if (bonkSmears[i].life <= 0) bonkSmears.splice(i, 1);
    }
    for (let i = exhaustPuffs.length - 1; i >= 0; i--) {
      exhaustPuffs[i].life -= rawDt;
      exhaustPuffs[i].y += exhaustPuffs[i].vy * rawDt;
      if (exhaustPuffs[i].life <= 0) exhaustPuffs.splice(i, 1);
    }

    // Smooth camera zoom when combo >= 3 or timer < 10s
    const targetZoom = combo >= 3 || timeLeft < 10 ? 1.05 : 1.0;
    camZoom += (targetZoom - camZoom) * Math.min(1, rawDt * 4.5);

    const criticalIntensity = timeLeft <= cfg.urgentSec ? 1 - Math.max(0, timeLeft) / Math.max(1, cfg.urgentSec) : 0;

    scene.render(elapsed, {
      feel,
      atmosphere: {
        godRays: true,
        dust: true,
        lanterns: [
          { x: 180, y: 38, r: 85, color: 'rgba(255, 202, 92, 0.28)', phase: 0 },
          { x: 640, y: 38, r: 85, color: 'rgba(255, 202, 92, 0.28)', phase: 1.5 }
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
        const optBg = getMinigameArtImage('day2_jukir', 'bg');
        if (optBg) {
          ctx.drawImage(optBg, 0, 0, W, H);
        } else {
          const cached = cache.getOrBake('day2_parking_dawn_bg', W, H, (octx, ow, oh) => {
            drawParkingLotBg(octx, ow, oh);
          });
          if (cached) ctx.drawImage(cached, 0, 0);
        }
        if (combo >= 3) {
          drawAnimeSpeedLines(ctx, W, H, W / 2, H / 2, elapsed, 'rgba(255, 215, 90, 0.2)', 28, 0.42);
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
        for (const sp of spots) {
          if (sp.entity) drawPeekingCharacter(ctx, sp, sp.entity, t);
          drawVehicle3Tone(ctx, sp, t);
        }
        for (const puff of exhaustPuffs) {
          ctx.fillStyle = `rgba(218, 212, 204, ${(puff.life * 0.4).toFixed(2)})`;
          ctx.fillRect(snapPx(puff.x), snapPx(puff.y), 4, 4);
        }
        ctx.restore();
      },
      drawFg: (ctx, W, H, t) => {
        drawForegroundParallaxAndBonks(ctx, W, H, t);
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

  updateMinigameTimerBar(root, 'mg2-tbar', timeLeft, maxDuration, cfg.urgentSec);
  rafId = requestAnimationFrame(loop);
}
