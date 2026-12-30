// KOHPITIAM — Studio Anime Film Montage Post-Minigame Cutscenes!
// 100% Real 32-Bit Studio Art (bg_cutscene_street, bg_cutscene_dawn, all 11 studio portraits)
// + Cohesive 32-Bit Pixel Stage Acting (wet-asphalt reflections, dash afterimages, fight dust)
// + Fast Persona-5 Eye-Strip Slashes, Diagonal Showdowns, 2-Frame Impact Flashes & Makoto Shinkai Epilogues!

import {
  drawAnamorphicGlint,
  drawAnimeAtmosphereOverlay,
  drawAnimeSlashWipe,
  drawCelebrationParticles,
  drawCinemaBackdrop,
  drawCinemaBokeh,
  drawCinemaCutFlash,
  drawCinemaSubtitle,
  drawCinemaTransition,
  drawCinemaVignette,
  drawCleanImpactFlash,
  drawDefeatDesaturationWash,
  drawDiagonalShowdown,
  drawForegroundParallax,
  drawImpactFreezeFrame,
  drawKeyCgFrame,
  drawMangaActionCallout,
  drawPersonaEyeCutIn,
  drawStagePixelActor,
  drawStudioCloseUpShot,
  drawSymbolicCornerCracks,
  easeInOutQuad,
  easeOutCubic
} from '../render/cinemaDirector.js';
import { MINIGAME_CONSEQUENCES } from '../config/balanceConfig.js';
import { getMinigameCutsceneScript } from '../data/minigameCutsceneScripts.js';
import { formatRp } from '../engine/state.js';
import { CHARACTER_STYLES, drawExpressivePortrait, getKeyCgImage } from '../render/pixelArtAtlas.js';
import { renderMinigamePixelIcon } from '../render/minigameVisualKit.js';
import { drawAnimeHorizontalLines, drawAnimeSpeedLines, drawTeamRocketTwinkle } from '../render/animeFx.js';
import { drawAnimatedStudioCutout, drawAnimeManpu } from '../render/spriteSheetEngine.js';
import { sfx } from '../engine/audio.js';

// Shared Dramatic 2-Shot Anime Defeat Sequence (Dutch-Angle Villain Dominance -> Slash Wipe -> Hero Vow!)
function drawAnimeDefeatSequence(ctx, W, H, cfg, t) {
  const {
    bg = 'bg_street',
    mood = 'rain',
    villain = 'bryan',
    hero = 'awen',
    villainName = 'Rival',
    villainLine = '"Heh, belum cukup kuat!"',
    heroLine = '"Belum selesai... aku akan membalasnya lewat data & strategi!"',
    accent = '#ff499e',
    sfxWord = 'GAWAT!!'
  } = cfg;

  const cycleLen = 5.6;
  const cycle = t % cycleLen;

  if (cycle < 2.7) {
    const p = cycle / 2.7;
    drawCinemaBackdrop(ctx, W, H, bg, { zoom: 1.2 + p * 0.12, panX: 30, rot: 0.05, mood, t });
    drawAnimeAtmosphereOverlay(ctx, W, H, 'dutch_villain', W * 0.56, t, accent);
    drawAnimeSpeedLines(ctx, W, H, W * 0.56, H * 0.45, t, 'rgba(239, 68, 68, 0.25)', 36, 0.38);
    drawAnimatedStudioCutout(ctx, villain, W * 0.56, H - 36, {
      height: 248, active: true, emotion: 'smug', actType: 'smug_lean', actTimer: cycle, manpu: 'menacing', t
    });
    if (p < 0.6) {
      drawMangaActionCallout(ctx, W * 0.24, H * 0.34, sfxWord, accent, -0.14, p / 0.6);
    }
    drawForegroundParallax(ctx, W, H, bg === 'bg_street' ? 'street_front' : 'kopitiam_rain', 30, t);
    drawCinemaSubtitle(ctx, W, H, villainName, villainLine, accent, 12);
  } else {
    const p = (cycle - 2.7) / (cycleLen - 2.7);
    drawCinemaBackdrop(ctx, W, H, bg, { zoom: 1.15 + p * 0.08, panX: -25, rot: -0.025, mood: 'rain', t });
    drawAnimeAtmosphereOverlay(ctx, W, H, 'spotlight', W * 0.48, t);
    drawAnimatedStudioCutout(ctx, hero, W * 0.48, H - 36, {
      height: 246, active: true, emotion: 'worried', actType: 'slump', actTimer: cycle - 2.7, manpu: p < 0.55 ? 'gloom_lines' : 'sweatdrop', t
    });
    if (p > 0.6) {
      drawAnamorphicGlint(ctx, W * 0.49, H * 0.36, Math.sin(((p - 0.6) / 0.4) * Math.PI), '#ffffff');
    }
    if (p < 0.2) drawAnimeSlashWipe(ctx, W, H, p / 0.2, accent);
    drawForegroundParallax(ctx, W, H, 'kopitiam_rain', -25, t);
    drawCinemaSubtitle(ctx, W, H, 'Bangkit Kembali', heroLine, '#93c5fd', 12);
  }
}

// Subtle painterly dust puff matching the 32-bit pixel street palette
function drawSoftDustPuff(ctx, x, y, r, alpha = 0.75, tint = '#f3e5cc') {
  const rad = Math.max(2, r);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const g = ctx.createRadialGradient(x - rad * 0.2, y - rad * 0.2, 1, x, y, rad);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.55, tint);
  g.addColorStop(1, 'rgba(90, 68, 52, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Cohesive miniature 32-bit wooden Posko Ormas stall that blends right onto bg_cutscene_street.webp!
function drawPixelPoskoStall(ctx, x, groundY, dmgP, t) {
  ctx.save();
  const shakeX = dmgP > 0 && dmgP < 0.95 ? Math.sin(t * 72) * (3 + dmgP * 7) : 0;
  const tilt = dmgP > 0 ? Math.sin(t * 16) * 0.1 * dmgP - dmgP * 0.14 : 0;
  const sinkY = Math.max(0, (dmgP - 0.68) / 0.32) * 58;
  ctx.translate(x + shakeX, groundY + sinkY);
  ctx.rotate(tilt);

  // Soft wet-street ground shadow
  ctx.fillStyle = 'rgba(10, 8, 12, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 62, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#24140c';
  // Wooden framing & camo tarpaulin booth (scaled cleanly to match 32-bit pixel sprites!)
  const wg = ctx.createLinearGradient(-52, -74, 52, 0);
  wg.addColorStop(0, '#c2410c');
  wg.addColorStop(1, '#5c1a08');
  ctx.fillStyle = wg;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-52, -72, 104, 72, 3);
  ctx.fill();
  ctx.stroke();

  // Camo dark stripes
  ctx.fillStyle = '#18181b';
  ctx.fillRect(-50, -48, 100, 9);
  ctx.fillRect(-50, -24, 100, 8);
  // Stall counter opening
  ctx.fillStyle = '#29150b';
  ctx.fillRect(-28, -40, 56, 40);
  ctx.strokeRect(-28, -40, 56, 40);

  // Slanted tin roof (pops loose during demolition!)
  ctx.save();
  ctx.translate(0, -72 - dmgP * 14);
  ctx.rotate(dmgP * 0.24);
  ctx.fillStyle = '#450a0a';
  ctx.beginPath();
  ctx.moveTo(-62, 2); ctx.lineTo(0, -22); ctx.lineTo(62, 2); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();

  // Crisp stall header sign
  ctx.save();
  ctx.translate(0, -64);
  ctx.rotate(dmgP > 0.25 ? (dmgP - 0.25) * 0.45 : 0);
  ctx.fillStyle = '#18181b';
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 1.6;
  ctx.fillRect(-44, -9, 88, 17);
  ctx.strokeRect(-44, -9, 88, 17);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 8px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('POSKO ORMAS', 0, 2.5);
  ctx.restore();

  if (dmgP > 0.12) {
    ctx.strokeStyle = '#090503';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-34, -54); ctx.lineTo(-14, -32); ctx.lineTo(-28, -6);
    if (dmgP > 0.4) {
      ctx.moveTo(32, -52); ctx.lineTo(14, -26); ctx.lineTo(28, -4);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Cohesive 32-bit pixel delivery pickup sized to fit bg_cutscene_street.webp!
function drawPixelDeliveryPickup(ctx, x, y, scale = 1, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const outline = '#1b110c';

  // Headlight beam across wet asphalt
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const hl = ctx.createLinearGradient(58, -14, 240, -6);
  hl.addColorStop(0, 'rgba(255, 244, 175, 0.55)');
  hl.addColorStop(1, 'rgba(255, 244, 175, 0)');
  ctx.fillStyle = hl;
  ctx.beginPath();
  ctx.moveTo(56, -20); ctx.lineTo(240, -44); ctx.lineTo(240, 14); ctx.lineTo(56, -8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Ground shadow
  ctx.fillStyle = 'rgba(8, 10, 14, 0.48)';
  ctx.beginPath(); ctx.ellipse(0, 4, 62, 9, 0, 0, Math.PI * 2); ctx.fill();

  // Cargo coffee sacks & chilled milk crates
  ctx.fillStyle = '#925b2e'; ctx.strokeStyle = outline; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-54, -42, 26, 20, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath(); ctx.roundRect(-30, -39, 22, 17, 3); ctx.fill(); ctx.stroke();

  // Emerald Kopitiam pickup body
  const bg = ctx.createLinearGradient(0, -44, 0, -4);
  bg.addColorStop(0, '#10b981'); bg.addColorStop(1, '#065f46');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(-56, -26, 60, 22, 3); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, -4); ctx.lineTo(2, -48); ctx.lineTo(36, -48); ctx.lineTo(52, -26); ctx.lineTo(58, -22); ctx.lineTo(58, -4);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // Window + gold stripe
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.moveTo(8, -43); ctx.lineTo(32, -43); ctx.lineTo(44, -27); ctx.lineTo(8, -27); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-54, -16, 108, 3);

  // Wheels
  for (const wx of [-34, 36]) {
    ctx.save(); ctx.translate(wx, -3); ctx.rotate(t * 24);
    ctx.fillStyle = '#111827'; ctx.strokeStyle = outline; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// Cute cohesive 32-bit pixel Mochi tabby cat & tiny warehouse rat
function drawPixelMochi(ctx, x, y, facing = 1, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  const outline = '#26160e';
  ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = outline; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(0, -8, 12, 7.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(10, -14, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -20); ctx.lineTo(4, -27); ctx.lineTo(10, -21); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(11, -21); ctx.lineTo(16, -27); ctx.lineTo(16, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Red kopitiam hero collar
  ctx.fillStyle = '#ef4444'; ctx.fillRect(3, -10, 10, 3);
  ctx.fillStyle = '#fef08a'; ctx.fillRect(11, -15, 2.5, 2.5);
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-11, -9); ctx.quadraticCurveTo(-20, -18 + Math.sin(t * 16) * 4, -22, -22); ctx.stroke();
  ctx.restore();
}

function drawPixelRat(ctx, x, y, facing = 1, t = 0) {
  ctx.save();
  ctx.translate(x, y - Math.abs(Math.sin(t * 22)) * 3);
  ctx.scale(facing, 1);
  ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-9, -4); ctx.quadraticCurveTo(-18, -8 + Math.sin(t * 24) * 3, -21, -2); ctx.stroke();
  ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(0, -5, 9.5, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(4, -10, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(6.5, -6, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(7, -6, 0.9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function mountPostMinigameCutscene(canvas, minigameId, won) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const streetY = H - 72;

  let rafId = 0;
  let t = 0;
  let lastTs = 0;
  let lastBeat = -1;
  let lastTwinkle = -1;

  const onHitBeat = (b) => {
    if (b !== lastBeat) {
      lastBeat = b;
      if (won) {
        if (minigameId === 'day7_duel') sfx.gavelSlam();
        else sfx.impactHit();
      }
    }
  };
  const onTwinkleOnce = (cIdx) => {
    if (cIdx !== lastTwinkle) {
      lastTwinkle = cIdx;
      if (won) sfx.animeTwinkle();
    }
  };

  const targetBarH = minigameId === 'day7_duel' ? 24 : minigameId === 'day3_ormas' ? 18 : 14;
  let curBarH = 0;

  function renderFrame(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.max(0.001, Math.min(0.05, (ts - lastTs) / 1000));
    lastTs = ts;
    t += dt;
    curBarH += (targetBarH - curBarH) * Math.min(1, dt * 5.0);

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (minigameId === 'day1_banner') {
      sceneDay1Banner(ctx, W, H, streetY, t, won, onHitBeat);
    } else if (minigameId === 'day2_jukir') {
      sceneDay2Jukir(ctx, W, H, streetY, t, won, onHitBeat, onTwinkleOnce);
    } else if (minigameId === 'day3_ormas') {
      sceneDay3Ormas(ctx, W, H, streetY, t, won, onHitBeat, onTwinkleOnce);
    } else if (minigameId === 'day4_traffic') {
      sceneDay4Traffic(ctx, W, H, streetY, t, won);
    } else if (minigameId === 'day5_rats') {
      sceneDay5Rats(ctx, W, H, streetY, t, won, onHitBeat, onTwinkleOnce);
    } else if (minigameId === 'day6_audit') {
      sceneDay6Audit(ctx, W, H, streetY, t, won, onHitBeat);
    } else if (minigameId === 'day7_duel') {
      sceneDay7Duel(ctx, W, H, streetY, t, won, onHitBeat);
    } else if (minigameId && minigameId.startsWith('endless_')) {
      sceneEndlessCrisis(ctx, W, H, minigameId, t, won, onHitBeat);
    } else {
      drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.08, mood: 'sunset', t });
    }

    drawCinemaVignette(ctx, W, H, Math.round(curBarH));
    ctx.restore();
    rafId = requestAnimationFrame(renderFrame);
  }

  rafId = requestAnimationFrame(renderFrame);
  return () => cancelAnimationFrame(rafId);
}

// ============================================================
// HARI 1: SABOTASE SPANDUK RIVAL — LIVE STREET DASH + STUDIO EYE-SLASH!
// ============================================================
function sceneDay1Banner(ctx, W, H, streetY, t, won, onHitBeat) {
  const cycleLen = 6.8;
  const cycle = t % cycleLen;

  if (!won) {
    drawAnimeDefeatSequence(ctx, W, H, {
      bg: 'bg_street', mood: 'sunset', villain: 'bryan', hero: 'awen',
      villainName: 'Bryan (Rival)',
      villainLine: '"Spandukku masih berdiri kokoh! Semua pelanggan pagi akan belok ke kafeku!"',
      heroLine: '"Tunggu saja Bryan... aku masih bisa membalikkan keadaan di operasional hari ini!"',
      accent: '#ff499e', sfxWord: 'HEH...!!'
    }, t);
    return;
  }

  if (cycle < 1.8) {
    // SHOT 1: Real bg_cutscene_street.webp camera panning from Hok Seng awning banner to Bryan's neon café!
    const p = cycle / 1.8;
    const pan = -55 + easeInOutQuad(p) * 105;
    drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.24, panX: pan, panY: -10, mood: 'sunset', t });

    // Glowing neon-pink rival banner hanging over Kedai Hok Seng on left
    const bx = 210 - pan * 0.85;
    ctx.fillStyle = 'rgba(255, 42, 133, 0.92)'; ctx.strokeStyle = '#00f5d4'; ctx.lineWidth = 2.5;
    ctx.fillRect(bx - 88, 126, 176, 32); ctx.strokeRect(bx - 88, 126, 176, 32);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText('BRYAN CAFE -50%', bx, 146);

    // 32-bit Awen dashing forward across the wet street toward the banner while Bryan smirks across the road!
    drawStagePixelActor(ctx, 'awen', 160 + p * 120 - pan * 0.6, streetY, {
      facing: 1, scale: 1.18, walkPhase: t * 18, lean: 0.14, reflect: true, afterimage: true, t
    });
    drawStagePixelActor(ctx, 'bryan', 625 - pan * 0.6, streetY, {
      facing: -1, scale: 1.16, reflect: true, emote: '!', t
    });
    drawCinemaSubtitle(ctx, W, H, 'Awen', '"Spanduk ilegal Bryan berhasil terpotong dan melayang ke seberang jalan!"', '#45d19e', 12);
  } else if (cycle < 2.7) {
    // SHOT 2: Snappy Persona-5 Eye-Strip Cut-In of REAL Studio Awen!
    const p = (cycle - 1.8) / 0.9;
    drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.32, panX: 0, mood: 'sunset', t });
    drawAnimeSpeedLines(ctx, W, H, W / 2, H / 2, t, 'rgba(255, 224, 130, 0.28)', 36, 0.35);
    drawPersonaEyeCutIn(ctx, W, H, p, {
      portraitKey: 'awen', label: 'POTONG SABOTASE!', accent: '#45d19e', glint: true, yRatio: 0.44, bandRatio: 0.42
    });
  } else if (cycle < 4.5) {
    // SHOT 3: 2-Frame Impact Flash → Neon Banner Flies Across Street & Slaps Bryan + Reaction Micro-Cut!
    const p = (cycle - 2.7) / 1.8;
    onHitBeat(Math.floor(t / cycleLen) * 10 + 1);
    if (p < 0.09) {
      drawCleanImpactFlash(ctx, W, H, 520, 150, 'SLASH!!', '#ffe066', p / 0.09);
      return;
    }
    if (p > 0.55 && p < 0.94) {
      // Fast 0.7s anime reaction cut: REAL Studio Bryan recoiling in crimson shock + shock bolts!
      const rp = (p - 0.55) / 0.39;
      drawStudioCloseUpShot(ctx, W, H, 'bryan', {
        progress: rp, zoomStart: 1.16, zoomEnd: 1.36, shake: 7, shock: true, t
      });
      drawAnimeSpeedLines(ctx, W, H, W / 2, H / 2, t, 'rgba(255, 73, 158, 0.38)', 44, 0.32);
      drawAnimeManpu(ctx, 'shock_bolts', W * 0.56, H * 0.25, t, 1.15);
      drawMangaActionCallout(ctx, W * 0.24, H * 0.3, 'GAAAH!!', '#ff85b3', -0.15, rp);
      drawCinemaSubtitle(ctx, W, H, 'Bryan (Rival)', '"T-TIDAK MUNGKIN!! Spanduk mahalku malah terbang membungkus mukaku sendiri?!"', '#ff499e', 12);
      return;
    }
    const shake = p < 0.35 ? Math.sin(t * 72) * 8 : 0;
    ctx.save();
    ctx.translate(shake, shake * 0.4);
    drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.28, panX: 45, mood: 'sunset', t });
    // Flying neon banner cloth whipping straight onto 32-bit Bryan!
    const bp = Math.min(1, p * 2.1);
    const fx = 280 + bp * 320;
    const fy = 128 + bp * (streetY - 154) - Math.sin(bp * Math.PI) * 45;
    drawStagePixelActor(ctx, 'bryan', 605 + (bp > 0.7 ? (bp - 0.7) * 90 : 0), streetY, {
      facing: -1, scale: 1.18, rotation: bp > 0.7 ? (bp - 0.7) * 2.2 : 0, reflect: true, t
    });
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(-0.2 + bp * 0.5);
    ctx.fillStyle = '#ff2a85'; ctx.strokeStyle = '#00f5d4'; ctx.lineWidth = 2.5;
    ctx.fillRect(-52, -14, 104, 28); ctx.strokeRect(-52, -14, 104, 28);
    ctx.restore();
    drawStagePixelActor(ctx, 'awen', 250, streetY, { facing: 1, scale: 1.18, reflect: true, t });
    ctx.restore();
    drawCinemaSubtitle(ctx, W, H, 'Bryan (Rival)', '"GAAH!! Tolong lepaskan spanduk ini dari wajahku!!"', '#ff499e', 12);
  } else {
    // SHOT 4: Makoto Shinkai Golden-Hour Studio Close-Up of REAL Studio Awen!
    const p = (cycle - 4.5) / (cycleLen - 4.5);
    drawStudioCloseUpShot(ctx, W, H, 'awen', {
      progress: p, zoomStart: 1.06, zoomEnd: 1.18, warmGold: true, glint: true, t
    });
    if (p < 0.14) drawCinemaCutFlash(ctx, W, H, p / 0.14);
    drawCinemaSubtitle(ctx, W, H, 'Awen', '"Papan menu Kedai Hok Seng kembali bersih. Sekarang kita menangkan persaingan lewat kualitas & data!"', '#45d19e', 12);
  }
}

// ============================================================
// HARI 2: JUKIR DIKEJAR & DIGEBUKIN WARGA — REAL STREET CHASE + RAPID EYE MONTAGE!
// ============================================================
function sceneDay2Jukir(ctx, W, H, streetY, t, won, onHitBeat, onTwinkle) {
  const cycleLen = 7.4;
  const cycle = t % cycleLen;
  const cycleIdx = Math.floor(t / cycleLen);

  if (!won) {
    drawAnimeDefeatSequence(ctx, W, H, {
      bg: 'bg_street', mood: 'sunset', villain: 'jukir', hero: 'kaksiti',
      villainName: 'Oknum Jukir',
      villainLine: '"Heh, parkir sini wajib setor! Jangan harap pelanggan bisa parkir gratis!"',
      heroLine: '"Sabar, Mas Awen... besok kita kumpulkan warga untuk usir pungli ini!"',
      accent: '#ff6b1a', sfxWord: 'PRIIIT!!'
    }, t);
    return;
  }

  if (cycle < 1.9) {
    // SHOT 1: Live Tracking Chase on REAL bg_cutscene_street.webp with wet-street reflections!
    const p = cycle / 1.9;
    const pan = -68 + p * 136;
    drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.32, panX: pan, panY: 16, mood: 'sunset', t });
    drawAnimeHorizontalLines(ctx, W, H, t, 'rgba(255, 224, 130, 0.26)', 16);

    // Kicking dust puffs under sprinting feet
    for (let i = 0; i < 5; i++) {
      const dp = (((t * 3 + i * 0.22) % 1) + 1) % 1;
      drawSoftDustPuff(ctx, 160 + i * 115 - dp * 55, streetY - 6 - dp * 12, 12 + dp * 10, (1 - dp) * 0.65);
    }

    // Angry 32-bit citizens sprinting after panicked 32-bit Jukir!
    const baseShift = p * 95;
    drawStagePixelActor(ctx, 'warga_mhs', 110 + baseShift, streetY - 2, { facing: 1, scale: 1.12, walkPhase: t * 20, lean: 0.14, reflect: true, afterimage: true, t });
    drawStagePixelActor(ctx, 'engkong', 200 + baseShift, streetY, { facing: 1, scale: 1.14, walkPhase: t * 19 + 1, lean: 0.14, reflect: true, afterimage: true, t });
    drawStagePixelActor(ctx, 'ojol', 292 + baseShift, streetY + 2, { facing: 1, scale: 1.16, walkPhase: t * 21 + 2, lean: 0.16, reflect: true, afterimage: true, t });
    drawStagePixelActor(ctx, 'kaksiti', 385 + baseShift, streetY + 3, { facing: 1, scale: 1.18, walkPhase: t * 22 + 3, lean: 0.16, reflect: true, afterimage: true, emote: '!', t });
    drawStagePixelActor(ctx, 'jukir', 575 + baseShift * 0.88, streetY + 2, { facing: 1, scale: 1.18, walkPhase: t * 26, lean: 0.22, reflect: true, afterimage: true, emote: '!', t });

    drawCinemaSubtitle(ctx, W, H, 'Warga & Pelanggan Pecinan', '"HEH JUKIR PUNGLI!! BERANI-BERANINYA MALAK DI KEDAI HOK SENG!! JANGAN KABUR!!"', '#ffd166', 12);
  } else if (cycle < 3.0) {
    // SHOT 2: Blazing 3-Beat Rapid Persona-5 Eye-Strip Montage (0.36s each!)
    const local = cycle - 1.9;
    const beat = Math.min(2, Math.floor(local / 0.366));
    const bp = (local % 0.366) / 0.366;
    const cast = [
      { key: 'kaksiti', label: 'KAK SITI — TANGKAP!', accent: '#ffd166', fromRight: false },
      { key: 'ojol', label: 'BANG OJOL — HADANG!', accent: '#45d19e', fromRight: true },
      { key: 'engkong', label: 'ENGKONG — KASIH PAHAM!', accent: '#ff6b6b', fromRight: false }
    ][beat];
    drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.38, panX: 40, mood: 'sunset', t });
    drawAnimeSpeedLines(ctx, W, H, W / 2, H / 2, t, 'rgba(255, 224, 120, 0.32)', 40, 0.34);
    drawPersonaEyeCutIn(ctx, W, H, Math.min(0.88, bp * 1.15), {
      portraitKey: cast.key, label: cast.label, accent: cast.accent, glint: cast.key === 'engkong', yRatio: 0.45, bandRatio: 0.44, fromRight: cast.fromRight
    });
  } else if (cycle < 5.0) {
    // SHOT 3: Live Street Brawl Vortex + 2-Frame Impact Flashes + Rapid Studio Jukir Shock Micro-Cuts!
    const local = cycle - 3.0;
    const slot = Math.floor(local / 0.5); // 4 rapid beats!
    const sp = (local % 0.5) / 0.5;
    onHitBeat(cycleIdx * 20 + slot);

    if (sp < 0.16) {
      const words = ['PLAK!!', 'BUAGH!!', 'DOOON!!', 'KAPOK!!'];
      drawCleanImpactFlash(ctx, W, H, 430, 150, words[slot % 4], '#ffe066', sp / 0.16);
      return;
    }

    // Alternate crisp Persona-5 Cutout Combo Clash on odd hits (REAL transparent studio Kak Siti / Ojol vs recoiling Jukir!)
    if (slot % 2 === 1 && sp > 0.22 && sp < 0.88) {
      const cp = (sp - 0.22) / 0.66;
      drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.45, panX: 35, rot: -0.045, mood: 'sunset', t });
      drawAnimeSpeedLines(ctx, W, H, W / 2, H / 2, t, 'rgba(255, 110, 80, 0.42)', 48, 0.28);
      // Real transparent studio attacker lunging in from left while transparent studio Jukir blasts backward!
      const attacker = slot === 1 ? 'kaksiti' : 'ojol';
      drawAnimatedStudioCutout(ctx, attacker, 210 + easeOutCubic(cp) * 85, H - 10, {
        height: 274, active: true, emotion: 'angry', actType: 'lunge', actTimer: cp * 0.4, manpu: 'anger_vein', t
      });
      drawAnimatedStudioCutout(ctx, 'jukir', 525 + cp * 68, H - 6, {
        height: 278, active: true, emotion: 'shock', actType: 'recoil', actTimer: cp * 0.4, manpu: 'shock_bolts', rotation: 0.14 + cp * 0.18, t
      });
      drawMangaActionCallout(ctx, W * 0.46, H * 0.24, slot === 1 ? 'RASAKAN!!' : 'KAPOK!!', '#ffe066', -0.12, cp);
      drawCinemaSubtitle(ctx, W, H, 'Oknum Jukir', '"ADUH AMPUN BU!! AMPUN BANG OJOL!! SAYA KAPOK TIDAK MINTA PARKIR LIAR LAGI!!"', '#ff8585', 12);
      return;
    }

    const shake = Math.sin(t * 78) * 9;
    ctx.save();
    ctx.translate(shake, shake * 0.45);
    drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.48, panX: 35, panY: 22, mood: 'sunset', t });
    drawAnimeSpeedLines(ctx, W, H, 430, streetY - 28, t, 'rgba(255, 224, 120, 0.32)', 42, 0.32);

    // Swirling painterly cartoon-anime brawl dust vortex right on the real wet asphalt!
    for (let i = 0; i < 8; i++) {
      const ang = t * 9 + (i * Math.PI * 2) / 8;
      const dx = 430 + Math.cos(ang) * 52;
      const dy = streetY - 22 + Math.sin(ang) * 20;
      drawSoftDustPuff(ctx, dx, dy, 28 + (i % 3) * 8, 0.82);
    }
    // 32-bit fighters diving dynamically around Jukir in the cloud!
    drawStagePixelActor(ctx, 'jukir', 430 + Math.sin(t * 40) * 14, streetY - 8, { facing: slot % 2 === 0 ? -1 : 1, scale: 1.22, rotation: Math.sin(t * 32) * 0.4, t });
    drawStagePixelActor(ctx, 'kaksiti', 355 + Math.cos(t * 14) * 18, streetY, { facing: 1, scale: 1.2, walkPhase: t * 22, lean: 0.2, reflect: true, t });
    drawStagePixelActor(ctx, 'ojol', 508 - Math.cos(t * 14) * 18, streetY, { facing: -1, scale: 1.2, walkPhase: t * 22, lean: -0.2, reflect: true, t });
    drawStagePixelActor(ctx, 'engkong', 295, streetY + 2, { facing: 1, scale: 1.14, walkPhase: t * 14, reflect: true, t });
    ctx.restore();

    drawCinemaSubtitle(ctx, W, H, 'Oknum Jukir', '"ADUH AMPUN!! JANGAN DIKEROYOK!! SAYA JANJI KABUR DARI PECINAN!!"', '#ff8585', 12);
  } else {
    // SHOT 4: Sunset Sky Launch (Jukir Twinkles Away!) → Golden-Hour Studio Close-Up of REAL Studio Awen!
    const p = (cycle - 5.0) / (cycleLen - 5.0);
    if (p < 0.48) {
      const lp = p / 0.48;
      drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.15, panX: 20, panY: -28, mood: 'sunset', t });
      if (lp < 0.65) {
        const fp = lp / 0.65;
        const jx = 430 + fp * 270;
        const jy = streetY - 40 - fp * 175 - Math.sin(fp * Math.PI) * 40;
        drawStagePixelActor(ctx, 'jukir', jx, jy, { facing: 1, scale: Math.max(0.18, 1.0 - fp * 0.82), rotation: t * 20, t });
      } else {
        onTwinkle(cycleIdx);
        drawTeamRocketTwinkle(ctx, 705, 58, t);
      }
      drawStagePixelActor(ctx, 'kaksiti', 250, streetY, { facing: 1, scale: 1.16, walkPhase: t * 8, reflect: true, t });
      drawStagePixelActor(ctx, 'ojol', 330, streetY, { facing: 1, scale: 1.16, walkPhase: t * 8 + 1, reflect: true, t });
      drawStagePixelActor(ctx, 'engkong', 410, streetY, { facing: -1, scale: 1.14, walkPhase: t * 8 + 2, reflect: true, t });
      drawCinemaSubtitle(ctx, W, H, 'Warga Pecinan', '"Kapok kan!! Parkir depan Kedai Hok Seng sekarang 100% gratis dan aman!"', '#45d19e', 12);
    } else {
      const ep = (p - 0.48) / 0.52;
      drawStudioCloseUpShot(ctx, W, H, 'awen', {
        progress: ep, zoomStart: 1.06, zoomEnd: 1.18, warmGold: true, glint: true, t
      });
      if (ep < 0.16) drawCinemaCutFlash(ctx, W, H, ep / 0.16);
      drawCinemaSubtitle(ctx, W, H, 'Awen', '"Tanpa Biaya Siluman pungli parkir, kenyamanan pelanggan langsung meningkat!"', '#45d19e', 12);
    }
  }
}

// ============================================================
// HARI 3: WARGA DEMO & MEROBOHKAN POSKO ORMAS — REAL STREET PROTEST + DEMOLITION!
// ============================================================
function sceneDay3Ormas(ctx, W, H, streetY, t, won, onHitBeat, onTwinkle) {
  const cycleLen = 7.8;
  const cycle = t % cycleLen;
  const cycleIdx = Math.floor(t / cycleLen);

  if (!won) {
    drawAnimeDefeatSequence(ctx, W, H, {
      bg: 'bg_street', mood: 'rain', villain: 'ormas', hero: 'awen',
      villainName: 'Oknum Ormas',
      villainLine: '"Waktu habis, bos muda. Pilih bayar kwitansi damai atau kami pasang spanduk!"',
      heroLine: '"Sial... mereka memanfaatkan hujan badai. Aku harus menutup kebocoran kas ini!"',
      accent: '#f97316', sfxWord: 'PALAK!!'
    }, t);
    return;
  }

  if (cycle < 2.0) {
    // SHOT 1: Determined Citizens March on REAL bg_cutscene_street.webp Toward Posko Ormas Stall!
    const p = cycle / 2.0;
    const pan = -50 + p * 85;
    drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.24, panX: pan, panY: 10, mood: 'sunset', t });

    const poskoX = 635 - pan * 0.55;
    drawPixelPoskoStall(ctx, poskoX, streetY + 2, 0, t);
    drawStagePixelActor(ctx, 'ormas', poskoX - 72, streetY + 4, {
      facing: -1, scale: 1.18, reflect: true, emote: p > 0.55 ? '!' : null, t
    });

    // Marching 32-bit citizens carrying crisp pixel protest placards!
    const shift = p * 95 - pan * 0.45;
    drawStagePixelActor(ctx, 'warga_mhs', 95 + shift, streetY, { facing: 1, scale: 1.12, walkPhase: t * 12, reflect: true, placard: 'BELA UMKM!', t });
    drawStagePixelActor(ctx, 'ojol', 180 + shift, streetY + 2, { facing: 1, scale: 1.14, walkPhase: t * 12 + 1, reflect: true, placard: 'BUBARKAN!', t });
    drawStagePixelActor(ctx, 'kaksiti', 265 + shift, streetY + 3, { facing: 1, scale: 1.16, walkPhase: t * 12 + 2, reflect: true, placard: 'STOP PUNGLI', t });
    drawStagePixelActor(ctx, 'engkong', 340 + shift, streetY + 2, { facing: 1, scale: 1.14, walkPhase: t * 12 + 3, reflect: true, t });
    drawStagePixelActor(ctx, 'awen', 402 + shift, streetY + 4, { facing: 1, scale: 1.2, walkPhase: t * 12 + 4, reflect: true, emote: '!', t });

    drawCinemaSubtitle(ctx, W, H, 'Warga Sekampung Pecinan', '"Bukti izin usaha Awen sah!! Kami semua menuntut Posko Ormas liar dibubarkan hari ini!!"', '#ffd166', 12);
  } else if (cycle < 3.0) {
    // SHOT 2: Dramatic Diagonal Anime Split-Screen Showdown — REAL Studio Awen vs REAL Studio Bos Ormas!
    const p = (cycle - 2.0) / 1.0;
    drawDiagonalShowdown(ctx, W, H, 'awen', 'ormas', p, t, {
      leftAccent: '#45d19e', rightAccent: '#f97316', rightShock: p > 0.45
    });
    if (p > 0.35) drawAnamorphicGlint(ctx, W * 0.27, H * 0.28, Math.sin(p * Math.PI) * 0.9, '#ffffff');
    drawCinemaSubtitle(ctx, W, H, 'Awen', '"Semua pasal pungli kalian tidak punya dasar hukum — warga Pecinan sudah bersatu!"', '#45d19e', 12);
  } else if (cycle < 5.3) {
    // SHOT 3: Posko Ormas Shaking, Splintering & Collapsing ON REAL STREET + Studio Ormas Shock Cut!
    const local = cycle - 3.0;
    const dmgP = Math.min(1, local / 2.0);
    const beat = Math.floor(local / 0.58);
    const bp = (local % 0.58) / 0.58;
    onHitBeat(cycleIdx * 20 + beat);

    if (bp < 0.14 && beat < 3) {
      const words = ['BRAK!!', 'KRAAK!!', 'AMBRUK!!'];
      drawCleanImpactFlash(ctx, W, H, 540, 160, words[beat % 3], '#fb923c', bp / 0.14);
      return;
    }

    if (beat === 1 && bp > 0.22 && bp < 0.88) {
      // Crisp 0.4s anime reaction cut of REAL Studio Bos Ormas panicking + shock bolts!
      const rp = (bp - 0.22) / 0.66;
      drawStudioCloseUpShot(ctx, W, H, 'ormas', {
        progress: rp, zoomStart: 1.18, zoomEnd: 1.38, shake: 8, shock: true, t
      });
      drawAnimeSpeedLines(ctx, W, H, W / 2, H / 2, t, 'rgba(249, 115, 22, 0.4)', 44, 0.32);
      drawAnimeManpu(ctx, 'shock_bolts', W * 0.56, H * 0.24, t, 1.15);
      drawAnimeManpu(ctx, 'sweatdrop', W * 0.41, H * 0.34, t, 1.1);
      drawCinemaSubtitle(ctx, W, H, 'Oknum Ormas', '"AMPUN WARGA!! JANGAN HANCURKAN POSKO KAMI!! KAMI MENYERAH!!"', '#ff8585', 12);
      return;
    }

    const shake = Math.sin(t * 72) * (5 + dmgP * 5);
    ctx.save();
    ctx.translate(shake, shake * 0.45);
    drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.4, panX: 48, panY: 16, mood: 'sunset', t });
    drawAnimeSpeedLines(ctx, W, H, 550, streetY - 35, t, 'rgba(255, 130, 50, 0.28)', 38, 0.35);

    // Shaking & crumbling 32-bit Posko Ormas stall on the real street!
    drawPixelPoskoStall(ctx, 555, streetY + 2, dmgP, t);

    // Flying painted wooden planks & billowing dust clouds!
    for (let i = 0; i < 10; i++) {
      const dp = (((local * 1.4 + i * 0.15) % 1) + 1) % 1;
      const vx = (i % 2 === 0 ? -1 : 1) * (55 + (i * 19) % 110);
      const py = streetY - 36 - 140 * dp + 240 * dp * dp;
      ctx.save(); ctx.translate(555 + vx * dp, py); ctx.rotate(t * 14 + i);
      ctx.fillStyle = i % 2 === 0 ? '#9a3412' : '#f59e0b';
      ctx.fillRect(-10, -3, 20, 6);
      ctx.restore();
    }
    drawSoftDustPuff(ctx, 510, streetY - 14, 24 + dmgP * 18, 0.8);
    drawSoftDustPuff(ctx, 600, streetY - 18, 22 + dmgP * 20, 0.78);

    // Citizens surrounding & rocking the booth!
    drawStagePixelActor(ctx, 'kaksiti', 450, streetY + 2, { facing: 1, scale: 1.18, walkPhase: t * 18, lean: 0.16, reflect: true, t });
    drawStagePixelActor(ctx, 'ojol', 385, streetY + 3, { facing: 1, scale: 1.16, walkPhase: t * 18 + 1, lean: 0.15, reflect: true, t });
    drawStagePixelActor(ctx, 'engkong', 665, streetY + 2, { facing: -1, scale: 1.15, walkPhase: t * 16, lean: -0.15, reflect: true, t });
    drawStagePixelActor(ctx, 'awen', 295, streetY + 4, { facing: 1, scale: 1.18, reflect: true, t });
    ctx.restore();

    drawCinemaSubtitle(ctx, W, H, 'Oknum Ormas', '"AMPUN WARGA!! POSKO KAMI MAU ROBOH!! KAMI BUBAR SEKARANG JUGA!!"', '#ff8585', 12);
  } else {
    // SHOT 4: Bos Ormas Sprinting Off With Crisp White Flag → Warm Studio Pak Hok Golden Epilogue!
    const p = (cycle - 5.3) / (cycleLen - 5.3);
    if (p < 0.46) {
      const sp = p / 0.46;
      drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.2, panX: 35, mood: 'sunset', t });
      drawCinemaBokeh(ctx, W, H, t, 'rgba(255, 226, 150, 0.55)', 18);
      // Smoking flattened rubble on curb
      drawSoftDustPuff(ctx, 540, streetY - 16, 26, 0.55);
      if (sp < 0.72) {
        drawStagePixelActor(ctx, 'ormas', 560 + (sp / 0.72) * 280, streetY + 2, {
          facing: 1, scale: 1.14, walkPhase: t * 24, lean: 0.22, whiteFlag: true, afterimage: true, reflect: true, t
        });
      } else {
        onTwinkle(cycleIdx);
        drawTeamRocketTwinkle(ctx, 735, 62, t);
      }
      drawStagePixelActor(ctx, 'awen', 260, streetY + 2, { facing: 1, scale: 1.18, reflect: true, t });
      drawStagePixelActor(ctx, 'pakhok', 185, streetY + 2, { facing: 1, scale: 1.16, walkPhase: t * 8, reflect: true, t });
      drawStagePixelActor(ctx, 'kaksiti', 340, streetY + 2, { facing: 1, scale: 1.16, walkPhase: t * 8 + 1, reflect: true, t });
      drawCinemaSubtitle(ctx, W, H, 'Warga Pecinan', '"Hore!! Bos Ormas kibarin bendera putih dan kabur dari Pecinan Raya!"', '#45d19e', 12);
    } else {
      const ep = (p - 0.46) / 0.54;
      drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.18 + ep * 0.08, panX: -20, mood: 'sunset', t });
      drawCinemaBokeh(ctx, W, H, t, 'rgba(255, 232, 148, 0.68)', 24);
      // Real transparent studio Pak Hok & Awen standing side-by-side over the golden sunset Pecinan street!
      drawAnimatedStudioCutout(ctx, 'pakhok', 285 - (1 - easeOutCubic(Math.min(1, ep * 2))) * 45, H - 10, {
        height: 280, active: true, emotion: 'happy', t
      });
      drawAnimatedStudioCutout(ctx, 'awen', 540 + (1 - easeOutCubic(Math.min(1, ep * 2))) * 45, H - 10, {
        height: 280, active: true, emotion: 'determined', t
      });
      if (ep > 0.25) drawAnamorphicGlint(ctx, 546, 118, Math.sin(ep * Math.PI), '#ffffff');
      if (ep < 0.16) drawCinemaCutFlash(ctx, W, H, ep / 0.16);
      drawCinemaSubtitle(ctx, W, H, 'Pak Hok', '"Luar biasa, Wen! Pembukuan sah dan dukungan warga membuat premanisme tak berkutik!"', '#ffd166', 12);
    }
  }
}

// ============================================================
// HARI 4: LOGISTIK GANG TIKUS — NIGHT STREET DRIFT + STUDIO OJOL & AWEN!
// ============================================================
function sceneDay4Traffic(ctx, W, H, streetY, t, won) {
  const cycleLen = 6.2;
  const cycle = t % cycleLen;

  if (!won) {
    drawAnimeDefeatSequence(ctx, W, H, {
      bg: 'bg_street', mood: 'night', villain: 'bryan', hero: 'ojol',
      villainName: 'Krisis Macet Jalan Protokol',
      villainLine: '"Maaf Mas Awen, macet total... sebagian es batu mencair dan susu rusak di jalan!"',
      heroLine: '"Jangan menyerah! Kita atur ulang menu & stok agar kedai tetap bisa buka hari ini!"',
      accent: '#f59e0b', sfxWord: 'MACET!!'
    }, t);
    return;
  }

  if (cycle < 2.2) {
    // SHOT 1: High-speed night pan across REAL bg_cutscene_street.webp with drifting pickup & tire smoke!
    const p = cycle / 2.2;
    const pan = -70 + p * 140;
    drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.36, panX: pan, panY: 16, mood: 'night', t });
    drawAnimeHorizontalLines(ctx, W, H, t, 'rgba(255, 240, 175, 0.35)', 24);
    const tx = 140 + easeOutCubic(p) * 380;
    for (let i = 0; i < 6; i++) {
      const sp = (((t * 3.2 + i * 0.18) % 1) + 1) % 1;
      drawSoftDustPuff(ctx, tx - 56 - sp * 110, streetY + 4 - sp * 18, 12 + sp * 16, (1 - sp) * 0.72, '#e2e8f0');
    }
    drawPixelDeliveryPickup(ctx, tx, streetY + 6 + Math.sin(t * 28) * 1.5, 1.12, t);
    drawCinemaSubtitle(ctx, W, H, 'Sopir Logistik', '"Tahan pegangan!! Rute gang tikus dari Mas Awen gila akuratnya!!"', '#45d19e', 12);
  } else if (cycle < 3.4) {
    // SHOT 2: Blazing Persona-5 Eye-Strip Cut-In of REAL Studio Bang Ojol!
    const p = (cycle - 2.2) / 1.2;
    drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.34, panX: 40, mood: 'night', t });
    drawAnimeHorizontalLines(ctx, W, H, t, 'rgba(74, 222, 128, 0.32)', 22);
    drawPersonaEyeCutIn(ctx, W, H, p, {
      portraitKey: 'ojol', label: 'SKRRRT — ON-TIME!', accent: '#45d19e', glint: true, yRatio: 0.44, bandRatio: 0.42
    });
  } else {
    // SHOT 3: Warm Dawn Arrival + Studio Close-Up of REAL Studio Bang Ojol & Awen!
    const p = (cycle - 3.4) / (cycleLen - 3.4);
    if (p < 0.45) {
      drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.16, panX: -40, mood: 'dawn', t });
      drawCinemaBokeh(ctx, W, H, t);
      drawPixelDeliveryPickup(ctx, 275, streetY + 6, 1.08, 0);
      drawStagePixelActor(ctx, 'ojol', 385, streetY + 2, { facing: 1, scale: 1.16, walkPhase: t * 10, reflect: true, t });
      drawStagePixelActor(ctx, 'awen', 455, streetY + 2, { facing: -1, scale: 1.18, reflect: true, t });
      drawCinemaSubtitle(ctx, W, H, 'Sopir Logistik', '"Semua peti susu, roti, telur, dan es kristal tiba segar 100% tepat sebelum buka!"', '#45d19e', 12);
    } else {
      const ep = (p - 0.45) / 0.55;
      drawStudioCloseUpShot(ctx, W, H, 'ojol', {
        progress: ep, zoomStart: 1.06, zoomEnd: 1.18, warmGold: true, glint: false, t
      });
      if (ep < 0.16) drawCinemaCutFlash(ctx, W, H, ep / 0.16);
      drawCinemaSubtitle(ctx, W, H, 'Sopir Logistik', '"Beres Mas Awen! Rantai pasok aman, kedai siap tempur penuh hari ini!"', '#45d19e', 12);
    }
  }
}

// ============================================================
// HARI 5: GUDANG MALAM — MOONLIT KOPITIAM + MOCHI & STUDIO PAK HOK!
// ============================================================
function sceneDay5Rats(ctx, W, H, streetY, t, won, onHitBeat, onTwinkle) {
  const cycleLen = 6.4;
  const cycle = t % cycleLen;
  const cycleIdx = Math.floor(t / cycleLen);

  if (!won) {
    drawAnimeDefeatSequence(ctx, W, H, {
      bg: 'bg_dawn', mood: 'night', villain: 'bryan', hero: 'pakhok',
      villainName: 'Gudang Jebol & Pajak +40%',
      villainLine: '"Aduh, tikus-tikus menjebol karung kopi dan roti kita di malam hari!"',
      heroLine: '"Tenang Yah... aku bakal ambil keputusan higienis & audit harga biar kita selamat!"',
      accent: '#ef4444', sfxWord: 'KRAAAK!!'
    }, t);
    return;
  }

  if (cycle < 2.2) {
    // SHOT 1: Moonlit bg_cutscene_dawn.webp — 32-bit Awen & Mochi chasing scurrying pixel rats across the tiles!
    const p = cycle / 2.2;
    drawCinemaBackdrop(ctx, W, H, 'bg_dawn', { zoom: 1.18, panX: -30 + p * 60, mood: 'night', t });
    for (let i = 0; i < 3; i++) {
      drawPixelRat(ctx, 430 + i * 55 + p * 180, streetY + 2, 1, t + i * 0.5);
    }
    const mx = 220 + p * 270;
    const my = streetY - Math.sin(p * Math.PI) * 52;
    drawPixelMochi(ctx, mx, my, 1, t);
    drawStagePixelActor(ctx, 'awen', 140 + p * 180, streetY + 2, {
      facing: 1, scale: 1.18, walkPhase: t * 20, lean: 0.16, afterimage: true, t
    });
    drawCinemaSubtitle(ctx, W, H, 'Awen', '"Ayo Mochi!! Sapu bersih semua tikus sebelum menyentuh karung kopi Pak Hok!!"', '#ffd166', 12);
  } else if (cycle < 3.4) {
    // SHOT 2: B&W Impact Flash + Persona-5 Eye-Strip of REAL Studio Awen!
    const p = (cycle - 2.2) / 1.2;
    onHitBeat(cycleIdx * 10 + 2);
    if (p < 0.12) {
      drawCleanImpactFlash(ctx, W, H, 420, 150, 'BERSIH!!', '#45d19e');
      return;
    }
    onTwinkle(cycleIdx);
    drawCinemaBackdrop(ctx, W, H, 'bg_dawn', { zoom: 1.22, mood: 'night', t });
    drawPersonaEyeCutIn(ctx, W, H, p, {
      portraitKey: 'awen', label: 'STOK 100% SELAMAT!', accent: '#45d19e', glint: true, yRatio: 0.44, bandRatio: 0.42
    });
  } else {
    // SHOT 3: Warm Golden Dawn Wash Over REAL Studio Pak Hok!
    const p = (cycle - 3.4) / (cycleLen - 3.4);
    drawStudioCloseUpShot(ctx, W, H, 'pakhok', {
      progress: p, zoomStart: 1.06, zoomEnd: 1.18, warmGold: true, glint: true, t
    });
    if (p < 0.14) drawCinemaCutFlash(ctx, W, H, p / 0.14);
    drawCinemaSubtitle(ctx, W, H, 'Pak Hok', '"Syukurlah, Wen! Seluruh stok kemarin selamat 100% — modal bahan aman dari lonjakan pajak impor +40%!"', '#ffd166', 12);
  }
}

// ============================================================
// HARI 6: ACE ATTORNEY FORENSIC AUDIT — REAL STUDIO CLASH + PALSU SEAL!
// ============================================================
function sceneDay6Audit(ctx, W, H, streetY, t, won, onHitBeat) {
  const cycleLen = 6.6;
  const cycle = t % cycleLen;
  const cycleIdx = Math.floor(t / cycleLen);

  if (!won) {
    drawAnimeDefeatSequence(ctx, W, H, {
      bg: 'bg_street', mood: 'hot', villain: 'mafia', hero: 'engkong',
      villainName: 'Mafia Tanah',
      villainLine: '"Gagal membuktikan pemalsuan? Separuh meja ruko ini kami segel sengketa hari ini!"',
      heroLine: '"Jangan gentar, Wen! Besok di meja bank kita bongkar semua permainan kotor mereka!"',
      accent: '#dc2626', sfxWord: 'DISITA!!'
    }, t);
    return;
  }

  if (cycle < 1.8) {
    // SHOT 1: Tense Golden-Afternoon Standoff on REAL bg_cutscene_street.webp!
    const p = cycle / 1.8;
    drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.24, panX: -20 + p * 40, mood: 'hot', t });
    drawStagePixelActor(ctx, 'engkong', 210, streetY + 2, { facing: 1, scale: 1.16, reflect: true, t });
    drawStagePixelActor(ctx, 'awen', 295 + p * 45, streetY + 3, { facing: 1, scale: 1.2, walkPhase: t * 10, reflect: true, emote: '!', t });
    drawStagePixelActor(ctx, 'mafia', 565, streetY + 2, { facing: -1, scale: 1.18, reflect: true, t });
    drawCinemaSubtitle(ctx, W, H, 'Awen', '"Lihat materai, tanggal, dan tanda tangan ini!! Sertifikat somasimu 100% PALSU!!"', '#45d19e', 12);
  } else if (cycle < 2.9) {
    // SHOT 2: Razor-Sharp Persona-5 / Ace Attorney Eye-Strip Cut-In of REAL Studio Awen!
    const p = (cycle - 1.8) / 1.1;
    drawCinemaBackdrop(ctx, W, H, 'bg_street', { zoom: 1.28, mood: 'hot', t });
    drawAnimeSpeedLines(ctx, W, H, W / 2, H / 2, t, 'rgba(255, 224, 120, 0.34)', 42, 0.34);
    drawPersonaEyeCutIn(ctx, W, H, p, {
      portraitKey: 'awen', label: 'OBJECTION — PALSU!!', accent: '#ffd166', glint: true, yRatio: 0.44, bandRatio: 0.44
    });
  } else if (cycle < 4.7) {
    // SHOT 3: 2-Frame Impact Flash → REAL Studio Mafia Tanah Recoiling Under Slamming Crimson "PALSU!!" Seal!
    const p = (cycle - 2.9) / 1.8;
    onHitBeat(cycleIdx * 10 + 3);
    if (p < 0.09) {
      drawCleanImpactFlash(ctx, W, H, 420, 150, 'PALSU!!', '#ff4d4d', p / 0.09);
      return;
    }
    drawStudioCloseUpShot(ctx, W, H, 'mafia', {
      progress: p, zoomStart: 1.16, zoomEnd: 1.32, shake: Math.max(0, (1 - p) * 9), shock: true, t
    });
    drawAnimeSpeedLines(ctx, W, H, W / 2, H / 2, t, 'rgba(220, 38, 38, 0.32)', 40, 0.34);

    // Slamming crimson legal seal stamping with crisp spring scale!
    const stampSc = 1 + Math.max(0, 1 - p * 4) * 1.4;
    ctx.save();
    ctx.translate(W * 0.72, H * 0.38);
    ctx.rotate(-0.16);
    ctx.scale(stampSc, stampSc);
    ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 4.5;
    ctx.fillStyle = 'rgba(153, 27, 27, 0.88)';
    ctx.beginPath(); ctx.roundRect(-78, -22, 156, 44, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 22px "Space Grotesk", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('PALSU!!', 0, 8);
    ctx.restore();

    drawCinemaSubtitle(ctx, W, H, 'Mafia Tanah', '"T-tidak mungkin! Bagaimana anak kedai kopi bisa menemukan 5 kejanggalan hukum sekaligus?!"', '#ff8585', 12);
  } else {
    // SHOT 4: Warm Sunset Victory Close-Up of REAL Studio Engkong Lim!
    const p = (cycle - 4.7) / (cycleLen - 4.7);
    drawStudioCloseUpShot(ctx, W, H, 'engkong', {
      progress: p, zoomStart: 1.05, zoomEnd: 1.17, warmGold: true, glint: true, t
    });
    if (p < 0.16) drawCinemaCutFlash(ctx, W, H, p / 0.16);
    drawCinemaSubtitle(ctx, W, H, 'Engkong Lim', '"Hebat, Wen!! Penipu berdasi langsung mati kutu di depan seluruh warga Pecinan Raya!"', '#45d19e', 12);
  }
}

// ============================================================
// HARI 7: GRAND BANK FINALE — BU RATNA VERDICT & SKAKMAT BRYAN!
// ============================================================
function sceneDay7Duel(ctx, W, H, streetY, t, won, onHitBeat) {
  const cycleLen = 7.4;
  const cycle = t % cycleLen;
  const cycleIdx = Math.floor(t / cycleLen);

  if (!won) {
    drawAnimeDefeatSequence(ctx, W, H, {
      bg: 'bg_bank', mood: 'court', villain: 'bryan', hero: 'awen',
      villainName: 'Bryan (Rival)',
      villainLine: '"Permainan selesai! Bu Ratna, saya siap melunasi lelang ruko ini sekarang juga!"',
      heroLine: '"Argh... angka kita masih kurang kuat di sidang ini. Lihat hasil evaluasi akhir..."',
      accent: '#D94E8A', sfxWord: 'SKAKMAT?!'
    }, t);
    return;
  }

  if (cycle < 1.9) {
    // SHOT 1: Dramatic Diagonal Clash — REAL Studio Awen vs REAL Studio Bryan!
    const p = cycle / 1.9;
    drawDiagonalShowdown(ctx, W, H, 'awen', 'bryan', p, t, {
      leftAccent: '#2E7D63', rightAccent: '#D94E8A', rightShock: p > 0.55
    });
    if (p > 0.35) drawAnamorphicGlint(ctx, W * 0.27, H * 0.28, Math.sin(p * Math.PI) * 0.9, '#FFF1C9');
    drawCinemaSubtitle(ctx, W, H, 'Awen', '"Rasio HPP, Margin Kotor, dan Solvabilitas kas Kedai Hok Seng terverifikasi 100% di pembukuan!"', '#45d19e', 24);
  } else if (cycle < 3.2) {
    // SHOT 2: Authoritative Eye-Strip of Bu Ratna inside Bank Nusantara!
    const p = (cycle - 1.9) / 1.3;
    drawCinemaBackdrop(ctx, W, H, 'bg_bank', { sceneId: 'bank_office', zoom: 1.18, mood: 'court', t });
    drawPersonaEyeCutIn(ctx, W, H, p, {
      portraitKey: 'ratna', label: 'VERIFIKASI SAH — DITOLAK!', accent: '#90B4D8', glint: true, yRatio: 0.44, bandRatio: 0.42, fromRight: true
    });
  } else if (cycle < 5.0) {
    // SHOT 3: 2-Frame Impact Flash → REAL Studio Bryan Shattering Under Lightning & Shock!
    const p = (cycle - 3.2) / 1.8;
    onHitBeat(cycleIdx * 10 + 4);
    if (p < 0.09) {
      drawCleanImpactFlash(ctx, W, H, 410, 150, 'SKAKMAT!!', '#ffe066', p / 0.09);
      return;
    }
    drawStudioCloseUpShot(ctx, W, H, 'bryan', {
      progress: p, zoomStart: 1.18, zoomEnd: 1.36, shake: Math.max(0, (1 - p) * 9), shock: true, t
    });
    drawAnimeSpeedLines(ctx, W, H, W / 2, H / 2, t, 'rgba(255, 215, 90, 0.35)', 44, 0.32);
    // Razor white-gold lightning crack across right half!
    if (p < 0.55) {
      ctx.save();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4;
      ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(W * 0.62, 14); ctx.lineTo(W * 0.56, 102); ctx.lineTo(W * 0.6, 114); ctx.lineTo(W * 0.54, H - 64);
      ctx.stroke();
      ctx.restore();
    }
    drawCinemaSubtitle(ctx, W, H, 'Bu Ratna (Bank)', '"Verifikasi selesai! Pembukuan Kedai Hok Seng sah dan sehat — klaim lelang Bryan resmi DITOLAK!"', '#38bdf8', 12);
  } else {
    // SHOT 4: Grand Makoto Shinkai Golden Sunrise Celebration inside Kedai Hok Seng!
    const p = (cycle - 5.0) / (cycleLen - 5.0);
    if (p < 0.48) {
      drawCinemaBackdrop(ctx, W, H, 'bg_dawn', { zoom: 1.1 + p * 0.1, panX: 0, mood: 'dawn', t });
      drawCinemaBokeh(ctx, W, H, t, 'rgba(255, 232, 148, 0.72)', 26);
      drawStagePixelActor(ctx, 'kaksiti', 260, streetY + 4, { facing: 1, scale: 1.18, walkPhase: t * 8, t });
      drawStagePixelActor(ctx, 'pakhok', 360, streetY + 4, { facing: 1, scale: 1.2, walkPhase: t * 8 + 1, t });
      drawStagePixelActor(ctx, 'awen', 460, streetY + 4, { facing: -1, scale: 1.22, walkPhase: t * 8 + 2, t });
      drawStagePixelActor(ctx, 'ratna', 575, streetY + 4, { facing: -1, scale: 1.18, t });
      drawCinemaSubtitle(ctx, W, H, 'Pak Hok', '"Terima kasih, Wen... Tujuh hari penuh keringat dan datamu menyelamatkan warisan kita!"', '#ffd166', 12);
    } else {
      const ep = (p - 0.48) / 0.52;
      drawCinemaBackdrop(ctx, W, H, 'bg_dawn', { zoom: 1.12 + ep * 0.08, panX: 0, mood: 'dawn', t });
      drawCinemaBokeh(ctx, W, H, t, 'rgba(255, 236, 160, 0.72)', 28);
      // Grand Transparent Studio Family Finale — Kak Siti, Pak Hok, Awen & Bu Ratna standing cleanly in golden dawn!
      drawAnimatedStudioCutout(ctx, 'kaksiti', 150, H - 10, { height: 248, active: true, emotion: 'happy', t });
      drawAnimatedStudioCutout(ctx, 'pakhok', 330, H - 10, { height: 268, active: true, emotion: 'happy', t });
      drawAnimatedStudioCutout(ctx, 'awen', 505, H - 10, { height: 278, active: true, emotion: 'determined', t });
      drawAnimatedStudioCutout(ctx, 'ratna', 685, H - 10, { height: 252, active: true, emotion: 'happy', t });
      if (ep > 0.25) drawAnamorphicGlint(ctx, 510, 118, Math.sin(ep * Math.PI), '#ffffff');
      if (ep < 0.16) drawCinemaCutFlash(ctx, W, H, ep / 0.16);
      drawCinemaSubtitle(ctx, W, H, 'Awen & Pak Hok', '"Kedai Kopi Hok Seng selamat! Menuju Evaluasi Akhir Bank!"', '#ffd166', 12);
    }
  }
}

// ============================================================
// 5 HARDCORE ENDLESS CRISIS POST-MINIGAME ANIME SAKUGA CUTSCENES!
// Every Endless minigame gets its own custom 3-Shot Anime Choreography (Win & Lose)!
// ============================================================
function sceneEndlessCrisis(ctx, W, H, minigameId, t, won, onHitBeat) {
  const mc = MINIGAME_CONSEQUENCES;
  const meta = {
    endless_espresso_rush: {
      bg: 'bg_dawn', mood: won ? 'dawn' : 'hot', hero: 'awen', partner: 'kaksiti',
      winTag: 'KATUP AMAN!!', impactWord: 'PSSSSSH!!', sfx1: 'SHUUU!!',
      winLine: '"Tekanan uap berhasil dijinakkan! Mesin kopi melaju +22% lebih cepat hari ini!"',
      loseLine: `"DUAR!! Katup uap jebol! Terpaksa keluar biaya servis darurat ${formatRp(mc.endless_espresso_rush.lose.illegalSurcharge)}!"`
    },
    endless_bpom_inspect: {
      bg: 'bg_dawn', mood: won ? 'dawn' : 'rain', hero: 'kaksiti', partner: 'awen',
      winTag: 'HIGIENIS A+!!', impactWord: 'NILAI A+!!', sfx1: 'KILAP✦',
      winLine: '"Dapur bersih mengkilap! Inspektur memberi nilai A+ dan pelanggan makin percaya!"',
      loseLine: `"Aduh! Ada pelanggaran kebersihan yang terlewat — kita kena denda sidak ${formatRp(mc.endless_bpom_inspect.lose.illegalSurcharge)}!"`
    },
    endless_fake_qris: {
      bg: 'bg_dawn', mood: won ? 'court' : 'night', hero: 'awen', partner: 'ratna',
      winTag: 'STRUK PALSU!!', impactWord: 'PALSU!!', sfx1: 'SCAN!!',
      winLine: '"Semua struk editan & merchant palsu langsung terdeteksi! Kas aman 100%!"',
      loseLine: `"Sial, ada transaksi QRIS editan yang lolos! Kas bocor ${formatRp(mc.endless_fake_qris.lose.illegalSurcharge)} hari ini!"`
    },
    endless_blackout: {
      bg: 'bg_street', mood: won ? 'sunset' : 'night', hero: 'ojol', partner: 'awen',
      winTag: 'GENSET ON!!', impactWord: 'BRUUUM!!', sfx1: 'ZAAAP!!',
      winLine: '"Lampu kembali menyala terang! Freezer aman dan seluruh es & susu terselamatkan!"',
      loseLine: `"Genset telat menyala... separuh es batu & susu mencair plus keluar biaya solar ${formatRp(mc.endless_blackout.lose.illegalSurcharge)}!"`
    },
    endless_flash_viral: {
      bg: 'bg_street', mood: won ? 'sunset' : 'rain', hero: 'awen', partner: 'kaksiti',
      winTag: '1M VIEWS!!', impactWord: 'VIRAL!!', sfx1: 'KLIING!!',
      winLine: '"Lima pesanan viral tersaji tanpa celah! Kedai langsung jadi topik hangat dan antrean membludak!"',
      loseLine: '"Pesanan viral telat keluar... komentar negatif bikin pelanggan hari ini berkurang!"'
    }
  }[minigameId] || {
    bg: 'bg_dawn', mood: 'dawn', hero: 'awen', partner: 'pakhok',
    winTag: 'KRISIS TERATASI!', impactWord: 'BERES!!', sfx1: 'SYUUT!!',
    winLine: '"Krisis mendadak berhasil diselesaikan dengan cepat!"',
    loseLine: '"Krisis lapangan berdampak pada kas dan operasional hari ini!"'
  };

  if (!won) {
    drawAnimeDefeatSequence(ctx, W, H, {
      bg: meta.bg, mood: meta.mood, villain: meta.hero, hero: meta.partner,
      villainName: 'Krisis Endless Tak Terkendali',
      villainLine: meta.loseLine,
      heroLine: '"Tarik napas... Mode Endless memang brutal, tapi kita masih bisa mengejar skor!"',
      accent: '#ef4444', sfxWord: 'GAWAT!!'
    }, t);
    return;
  }

  const cycleLen = 6.6;
  const cycle = t % cycleLen;

  if (cycle < 1.9) {
    // SHOT 1: Custom Crisis Action Setup with Dutch Angle & Bespoke Anime Props!
    const p = cycle / 1.9;
    const isBlackout = minigameId === 'endless_blackout';
    drawCinemaBackdrop(ctx, W, H, meta.bg, {
      zoom: 1.2 + p * 0.14, panX: -30 + p * 60, rot: -0.04,
      mood: isBlackout ? 'night' : meta.mood, t
    });
    drawAnimeHorizontalLines(ctx, W, H, t, 'rgba(255, 224, 130, 0.28)', 20);

    if (minigameId === 'endless_espresso_rush') {
      // Quivering high-pressure boiler gauge + hissing steam plumes!
      const gx = W * 0.68, gy = H * 0.44;
      for (let i = 0; i < 6; i++) {
        const sp = (((t * 2.8 + i * 0.18) % 1) + 1) % 1;
        drawSoftDustPuff(ctx, gx - 20 + Math.sin(t * 9 + i) * 35, gy - 45 - sp * 90, 14 + sp * 20, (1 - sp) * 0.72, '#ffffff');
      }
      ctx.save();
      ctx.translate(gx + Math.sin(t * 70) * 3, gy);
      ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(0, 0, 44, -0.8, 0.4); ctx.stroke();
      ctx.strokeStyle = '#45d19e'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(0, 0, 44, -2.3, -0.9); ctx.stroke();
      // Needle snapping from red back into green!
      const ang = 0.2 - easeOutCubic(p) * 1.75 + Math.sin(t * 40) * 0.08;
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * 40, Math.sin(ang) * 40); ctx.stroke();
      ctx.restore();
    } else if (minigameId === 'endless_bpom_inspect') {
      // Blinding diagonal sparkle wipe cleaning the kitchen!
      const wx = -80 + p * (W + 160);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const sg = ctx.createLinearGradient(wx - 70, 0, wx + 70, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)');
      sg.addColorStop(0.5, 'rgba(134, 239, 172, 0.55)');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(wx - 70, 0, 140, H);
      ctx.restore();
      drawAnimeManpu(ctx, 'sparkle', W * 0.65, H * 0.34, t, 1.35);
      drawAnimeManpu(ctx, 'sparkle', W * 0.78, H * 0.56, t + 0.4, 1.1);
    } else if (minigameId === 'endless_fake_qris') {
      // Suspicious glowing QRIS receipt scanned by a razor cyan audit laser!
      const rx = W * 0.67, ry = H * 0.44;
      ctx.save();
      ctx.translate(rx, ry); ctx.rotate(0.06);
      ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-52, -72, 104, 144, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.fillRect(-34, -44, 68, 52);
      ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-26, -36, 18, 18); ctx.fillRect(8, -36, 18, 18); ctx.fillRect(-26, -12, 18, 18);
      ctx.fillStyle = '#dc2626'; ctx.font = 'bold 11px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText('RP 999.000?', 0, 32);
      // Sweeping cyan forensic scan laser!
      const ly = -68 + ((p * 2) % 1) * 136;
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 4; ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.moveTo(-64, ly); ctx.lineTo(64, ly); ctx.stroke();
      ctx.restore();
    } else if (minigameId === 'endless_blackout') {
      // Pitch-dark blackout with electric blue generator sparks erupting!
      ctx.fillStyle = `rgba(3, 6, 14, ${0.72 * (1 - p * 0.5)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.5; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 16;
      for (let i = 0; i < 4; i++) {
        const sx = W * 0.66 + Math.sin(t * 25 + i * 2) * 38;
        const sy = H * 0.45 + Math.cos(t * 22 + i * 3) * 28;
        ctx.beginPath();
        ctx.moveTo(W * 0.66, H * 0.45);
        ctx.lineTo(sx, sy);
        ctx.lineTo(sx + Math.sin(t * 50 + i) * 32, sy - 24);
        ctx.stroke();
      }
      ctx.restore();
    } else if (minigameId === 'endless_flash_viral') {
      // Rapid camera strobe flashes & trending burst!
      if (Math.sin(t * 26) > 0.72) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(0, 0, W, H);
      }
      drawAnimeManpu(ctx, 'heart', W * 0.68, H * 0.32, t, 1.3);
      drawAnimeManpu(ctx, 'sparkle', W * 0.76, H * 0.52, t + 0.3, 1.25);
    }

    drawAnimatedStudioCutout(ctx, meta.hero, W * 0.3, H - 36, {
      height: 244, active: true, emotion: 'determined', actType: 'lunge', actTimer: cycle, manpu: 'exclaim', t
    });
    drawMangaActionCallout(ctx, W * 0.46, H * 0.24, meta.sfx1, '#ffe066', -0.14, p);
    drawCinemaSubtitle(ctx, W, H, 'Aksi Tanggap Krisis', `"Tahan! Jangan sampai krisis ini merusak operasional kedai!"`, '#ffd166', 12);
  } else if (cycle < 3.1) {
    // SHOT 2: Blazing Persona-5 Eye-Strip Cut-In of Hero!
    const p = (cycle - 1.9) / 1.2;
    drawCinemaBackdrop(ctx, W, H, meta.bg, { zoom: 1.3, mood: meta.mood, t });
    drawAnimeSpeedLines(ctx, W, H, W / 2, H / 2, t, 'rgba(255, 224, 120, 0.36)', 44, 0.34);
    drawPersonaEyeCutIn(ctx, W, H, p, {
      portraitKey: meta.hero, label: meta.winTag, accent: '#ffd166', glint: true, yRatio: 0.44, bandRatio: 0.44
    });
  } else {
    // SHOT 3: 2-Frame B&W Impact Flash -> Golden Heroic Victory Epilogue with Custom Stamp/FX!
    const p = (cycle - 3.1) / (cycleLen - 3.1);
    onHitBeat(Math.floor(t / cycleLen) * 10 + 7);
    if (p < 0.08) {
      drawCleanImpactFlash(ctx, W, H, W / 2, H / 2, meta.impactWord, '#45d19e', p / 0.08);
      return;
    }
    drawCinemaBackdrop(ctx, W, H, meta.bg, { zoom: 1.12 + p * 0.1, panX: 0, mood: meta.mood, t });
    drawAnimeAtmosphereOverlay(ctx, W, H, 'hero_rise', W * 0.52, t);
    drawCinemaBokeh(ctx, W, H, t, 'rgba(255, 232, 148, 0.72)', 26);
    drawAnimatedStudioCutout(ctx, meta.partner, 240, H - 36, {
      height: 242, active: true, emotion: 'happy', actType: 'hop', actTimer: cycle - 3.1, manpu: 'sparkle', t
    });
    drawAnimatedStudioCutout(ctx, meta.hero, 540, H - 36, {
      height: 248, active: true, emotion: 'determined', actType: 'lunge', actTimer: cycle - 3.1, t
    });
    if (p > 0.18) drawAnamorphicGlint(ctx, 546, 114, Math.sin(p * Math.PI), '#ffffff');

    // Slamming golden Victory Badge stamp for BPOM / QRIS / Viral!
    if (minigameId === 'endless_bpom_inspect' || minigameId === 'endless_fake_qris' || minigameId === 'endless_flash_viral') {
      const stP = Math.min(1, p * 3.5);
      const stSc = 1 + (1 - easeOutCubic(stP)) * 1.1;
      ctx.save();
      ctx.translate(W * 0.5, H * 0.25);
      ctx.rotate(-0.08);
      ctx.scale(stSc, stSc);
      ctx.fillStyle = minigameId === 'endless_fake_qris' ? 'rgba(185, 28, 28, 0.92)' : 'rgba(16, 85, 58, 0.92)';
      ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.roundRect(-84, -20, 168, 40, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe066'; ctx.font = '900 18px "Space Grotesk", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(meta.impactWord, 0, 6);
      ctx.restore();
    }

    if (p < 0.16) drawAnimeSlashWipe(ctx, W, H, p / 0.16, '#45d19e');
    drawForegroundParallax(ctx, W, H, meta.bg === 'bg_street' ? 'street_front' : 'kopitiam_dawn', 0, t);
    drawCinemaSubtitle(ctx, W, H, 'Krisis Endless Teratasi (+750 Skor)', meta.winLine, '#45d19e', 12);
  }
}

// ============================================================
// INTERACTIVE ANIME STORYBOARD DIRECTOR (VN BOX + HIT-FREEZE + SLOW-MO + LIP-SYNC + DEFERRED SUMMARY)
// Used automatically for minigames with declarative storyboards in MINIGAME_CUTSCENE_SCRIPTS (Day 1, Day 3, etc.),
// and falls back seamlessly to mountPostMinigameCutscene for legacy scenes.
// ============================================================
export function mountPostMinigameCutsceneStage(containerEl, minigameId, won, opts = {}) {
  if (!containerEl) return () => {};
  const {
    headline = won ? 'Krisis Lapangan Teratasi!' : 'Dampak Operasional Berlaku Hari Ini',
    summaryText = '',
    customSummaryHtml = null,
    onSummaryMount = null,
    onContinue = () => {},
    isPreview = false
  } = opts;

  const script = getMinigameCutsceneScript(minigameId, won);

  // Legacy fallback for minigames not yet migrated to MINIGAME_CUTSCENE_SCRIPTS
  if (!script) {
    containerEl.innerHTML = `
      <div style="text-align:center;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap;">
          <span class="pixel-badge ${won ? 'gold' : 'danger'}" style="font-size:12px;padding:6px 12px;display:inline-flex;align-items:center;gap:6px;">
            ${renderMinigamePixelIcon(won ? 'star' : 'warning', '', 14)}
            ${won ? 'CUTSCENE KEMENANGAN!' : 'CUTSCENE DAMPAK LAPANGAN'}
          </span>
          <h2 style="margin:0;font-size:19px;color:${won ? 'var(--gold-bright)' : '#ff8585'};">
            ${headline}
          </h2>
        </div>
        <canvas id="mg-comedy-canvas" class="mg-canvas" width="820" height="330" style="margin-bottom:12px;"></canvas>
        <p style="max-width:680px;margin:0 auto 14px;line-height:1.55;color:var(--text-light);font-size:14px;">
          ${summaryText}
        </p>
        <button id="mg-continue-btn" class="btn ${won ? 'btn-primary' : 'btn-gold'} btn-lg">
          Lanjutkan →
        </button>
      </div>
    `;
    const stopLegacy = mountPostMinigameCutscene(containerEl.querySelector('#mg-comedy-canvas'), minigameId, won);
    const contBtn = containerEl.querySelector('#mg-continue-btn');
    if (contBtn) {
      contBtn.onclick = () => {
        sfx.click();
        stopLegacy();
        onContinue();
      };
    }
    return stopLegacy;
  }

  // ---- GOLD-STANDARD INTERACTIVE ANIME STORYBOARD DIRECTOR ----
  const isVictory = script.pattern === 'victory_hype';
  const totalBeats = script.beats.length;
  const W = 820;
  const H = 330;

  containerEl.innerHTML = `
    <div class="mg-anime-cutscene-shell ${isVictory ? 'win' : 'lose'}" id="mg-anime-shell" style="text-align:left;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="pixel-badge ${isVictory ? 'gold' : 'danger'}" style="font-size:12px;padding:5px 11px;display:inline-flex;align-items:center;gap:6px;">
            ${renderMinigamePixelIcon(isVictory ? 'star' : 'warning', '', 14)}
            ${isVictory ? 'VICTORY CUTSCENE' : 'DEFEAT CUTSCENE'}${isPreview ? ' • PREVIEW' : ''}
          </span>
          <h2 style="margin:0;font-size:17px;color:${isVictory ? '#FAD4A6' : '#FCA5A5'};">${headline}</h2>
        </div>
        <button id="mg-cutscene-skip" class="btn btn-secondary" style="padding:5px 12px;font-size:12px;">
          Skip &gt;&gt;
        </button>
      </div>

      <div class="mg-canvas-frame" style="margin-bottom:10px;cursor:pointer;" id="mg-cutscene-stage-wrap">
        <canvas id="mg-comedy-canvas" class="mg-canvas mg-stage-canvas" width="${W}" height="${H}"></canvas>
      </div>

      <!-- Crisp Stardew Wood & Parchment Pixel-Art VN Dialogue Box -->
      <div id="mg-vn-box" style="display:flex;gap:12px;align-items:stretch;background:#F4E7CB;color:#2C1B12;border:3px solid #4A2B18;box-shadow:inset 0 0 0 2px #D9A441,0 4px 0 #2A1A14;border-radius:6px;padding:10px 12px;cursor:pointer;min-height:92px;">
        <div style="flex:0 0 76px;display:flex;flex-direction:column;align-items:center;justify-content:center;">
          <canvas id="mg-vn-portrait" width="76" height="76" style="width:76px;height:76px;border:2px solid #4A2B18;box-shadow:0 0 0 2px #D9A441;border-radius:4px;image-rendering:pixelated;background:#241712;"></canvas>
        </div>
        <div style="flex:1;display:flex;flex-direction:column;justify-content:space-between;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
            <span id="mg-vn-speaker" style="display:inline-block;padding:2px 9px;background:#4A2B18;color:#FAD4A6;border:1.5px solid #D9A441;border-radius:3px;font-size:12px;font-weight:800;letter-spacing:0.4px;">...</span>
            <span id="mg-vn-progress" class="mono" style="font-size:12px;color:#422B1A;font-weight:700;">1 / ${totalBeats}</span>
          </div>
          <div id="mg-vn-text" style="font-size:14.5px;line-height:1.5;font-weight:600;color:#24140B;min-height:42px;"></div>
          <div style="display:flex;justify-content:flex-end;align-items:center;margin-top:4px;">
            <span id="mg-vn-next" class="mono" style="font-size:12px;font-weight:800;color:#5C3216;letter-spacing:0.4px;">KLIK / SPASI ▼</span>
          </div>
        </div>
      </div>

      <!-- Deferred Consequence Summary (hidden until anime climax beat finishes or Skip is pressed!) -->
      <div id="mg-summary-panel" class="hidden" style="margin-top:12px;padding:12px 14px;background:${isVictory ? 'rgba(30, 74, 56, 0.92)' : 'rgba(64, 24, 28, 0.92)'};border:2.5px solid ${isVictory ? '#D9A441' : '#E85D5D'};border-radius:6px;">
        ${
          customSummaryHtml
            ? customSummaryHtml
            : `<div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
                 <div style="flex:1;min-width:260px;">
                   <div style="font-size:12px;font-weight:800;letter-spacing:0.5px;color:${isVictory ? '#FAD4A6' : '#FCA5A5'};margin-bottom:4px;display:flex;align-items:center;gap:6px;">
                     ${renderMinigamePixelIcon(isVictory ? 'stamp_ok' : 'alert', '', 14)}
                     <span>${isVictory ? 'DAMPAK POSITIF HARI INI' : 'KONSEKUENSI LAPANGAN HARI INI'}</span>
                   </div>
                   <p id="mg-summary-text" style="margin:0;line-height:1.5;color:#FFF5E6;font-size:13.5px;">${summaryText}</p>
                 </div>
                 <button id="mg-continue-btn" class="btn ${isVictory ? 'btn-primary' : 'btn-gold'} btn-lg" style="flex-shrink:0;">
                   ${isPreview ? 'Tutup Preview' : 'Lanjutkan →'}
                 </button>
               </div>`
        }
      </div>
    </div>
  `;

  const canvas = containerEl.querySelector('#mg-comedy-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const portraitCanvas = containerEl.querySelector('#mg-vn-portrait');
  const speakerEl = containerEl.querySelector('#mg-vn-speaker');
  const progressEl = containerEl.querySelector('#mg-vn-progress');
  const textEl = containerEl.querySelector('#mg-vn-text');
  const nextEl = containerEl.querySelector('#mg-vn-next');
  const vnBoxEl = containerEl.querySelector('#mg-vn-box');
  const stageWrapEl = containerEl.querySelector('#mg-cutscene-stage-wrap');
  const skipBtn = containerEl.querySelector('#mg-cutscene-skip');
  const summaryPanel = containerEl.querySelector('#mg-summary-panel');
  const contBtn = containerEl.querySelector('#mg-continue-btn');

  // Playback state machine: 'impact' -> ('cutin' if win) -> 'beat' (0..N-1) -> summaryRevealed
  let phase = 'impact';
  let phaseT = 0;
  let beatIdx = 0;
  let beatT = 0;
  let globalT = 0;
  let curBarH = 0;
  let typedChars = 0;
  let typeAcc = 0;
  let pauseRemMs = 0;
  let mouthOpen = 0;
  let blinkTimer = 2.8 + Math.random() * 1.4;
  let blinkActiveT = 0;
  let summaryRevealed = false;
  let stopped = false;
  let rafId = 0;
  let lastTs = 0;
  let lastBlipChar = -1;
  let impactSfxFired = false;
  let cutInSfxFired = false;

  function triggerBeatSfx(sfxName) {
    if (!sfxName) return;
    if (sfxName === 'victory_fanfare') {
      sfx.impactHit();
      if (typeof sfx.animeVictoryFanfare === 'function') sfx.animeVictoryFanfare();
    } else if (sfxName === 'defeat_scratch') {
      if (typeof sfx.animeRecordScratch === 'function') sfx.animeRecordScratch();
      if (typeof sfx.animeBassDrop === 'function') sfx.animeBassDrop();
    } else if (typeof sfx[sfxName] === 'function') {
      sfx[sfxName]();
    }
  }

  function enterBeat(idx) {
    phase = 'beat';
    beatIdx = Math.max(0, Math.min(totalBeats - 1, idx));
    beatT = 0;
    const beat = script.beats[beatIdx];
    typedChars = 0;
    typeAcc = 0;
    lastBlipChar = -1;
    pauseRemMs = Math.max(0, Number(beat.beatPauseMs) || 350);
    if (speakerEl) speakerEl.textContent = beat.speaker || 'Narasi';
    if (progressEl) progressEl.textContent = `${beatIdx + 1} / ${totalBeats}`;
    if (textEl) textEl.textContent = '...';
    if (nextEl) nextEl.textContent = 'JEDA DRAMATIS...';
    if (beat.sfx) triggerBeatSfx(beat.sfx);
  }

  function revealSummary() {
    if (summaryRevealed) return;
    summaryRevealed = true;
    if (summaryPanel && summaryPanel.classList) {
      summaryPanel.classList.remove('hidden');
    }
    if (nextEl) nextEl.textContent = 'SELESAI ✓';
  }

  function advanceAction() {
    if (stopped) return;
    if (phase === 'impact' || phase === 'cutin') {
      enterBeat(0);
      return;
    }
    const beat = script.beats[beatIdx];
    const fullText = beat.text || '';
    if (pauseRemMs > 0 || typedChars < fullText.length) {
      // Snap complete current dialogue line immediately
      pauseRemMs = 0;
      typedChars = fullText.length;
      if (textEl) textEl.textContent = fullText;
      if (nextEl) nextEl.textContent = beatIdx < totalBeats - 1 ? 'LANJUT ▼' : 'LIHAT HASIL ▼';
      sfx.click();
      return;
    }
    if (beatIdx < totalBeats - 1) {
      sfx.click();
      enterBeat(beatIdx + 1);
      return;
    }
    revealSummary();
  }

  function skipCutscene() {
    if (stopped) return;
    sfx.click();
    enterBeat(totalBeats - 1);
    const lastBeat = script.beats[totalBeats - 1];
    pauseRemMs = 0;
    typedChars = (lastBeat.text || '').length;
    if (textEl) textEl.textContent = lastBeat.text || '';
    revealSummary();
  }

  if (vnBoxEl) vnBoxEl.onclick = advanceAction;
  if (stageWrapEl) stageWrapEl.onclick = advanceAction;
  if (skipBtn) skipBtn.onclick = skipCutscene;
  if (contBtn) {
    contBtn.onclick = () => {
      sfx.click();
      cleanup();
      onContinue();
    };
  }
  if (typeof onSummaryMount === 'function' && summaryPanel) {
    onSummaryMount(summaryPanel, cleanup);
  }

  const onKeyDown = (e) => {
    if (stopped) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (summaryRevealed) {
        sfx.click();
        cleanup();
        onContinue();
      } else {
        advanceAction();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      skipCutscene();
    }
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKeyDown);
  }

  // Expose clean deterministic test hooks
  containerEl._cutsceneAdvance = advanceAction;
  containerEl._cutsceneSkip = skipCutscene;
  containerEl._cutsceneGetState = () => ({
    phase,
    beatIdx,
    totalBeats,
    typedChars,
    pauseRemMs,
    summaryRevealed,
    pattern: script.pattern,
    keyCgId: script.keyCgId
  });

  function renderBeatScene(beat, localT) {
    const cam = beat.camera || {};
    const camP = Math.min(1, localT / 3.8);
    const zoom = (cam.zoomStart ?? 1.1) + ((cam.zoomEnd ?? 1.16) - (cam.zoomStart ?? 1.1)) * easeInOutQuad(camP);
    const panX = (cam.panXStart ?? 0) + ((cam.panXEnd ?? 0) - (cam.panXStart ?? 0)) * easeInOutQuad(camP);
    const rot = cam.dutchAngle || 0;

    // Auto-priority Key CG full-screen if user dropped assets/art/cg/minigame_<id>_{win|lose}.webp into manifest!
    const hasCustomCg = beat.useKeyCg && Boolean(getKeyCgImage(script.keyCgId));
    if (hasCustomCg) {
      drawKeyCgFrame(ctx, W, H, script.keyCgId, {
        progress: camP,
        zoomStart: 1.0,
        zoomEnd: 1.07,
        panX: panX * 0.4,
        mood: beat.mood,
        t: globalT
      });
    } else {
      // 3-Layer Parallax Backdrop (Layer 0 sky 0.25x + Layer 1 midground 1.0x + lighting/god-rays)
      drawCinemaBackdrop(ctx, W, H, beat.bg || 'bg_street', {
        sceneId: beat.sceneId || 'street_front',
        zoom,
        panX,
        rot,
        mood: beat.mood || (isVictory ? 'sunset' : 'rain'),
        enableGodRays: isVictory,
        enableDust: true,
        t: globalT
      });

      if (beat.speedLines) {
        drawAnimeSpeedLines(ctx, W, H, W * 0.5, H * 0.46, globalT, beat.speedLines, 34, 0.34);
      }

      if (beat.celebration) {
        drawAnimeAtmosphereOverlay(ctx, W, H, 'hero_rise', W * 0.5, globalT, '#FAD4A6');
        drawCinemaBokeh(ctx, W, H, globalT, 'rgba(255, 226, 150, 0.58)', 20);
      } else if (!isVictory) {
        drawAnimeAtmosphereOverlay(ctx, W, H, 'dutch_villain', W * 0.58, globalT, beat.accent || '#8CB8DE');
      }

      // Layer 1B: Animated Multi-State Studio Actors (breathing, blinking, lip-sync, acting & manpu!)
      const isTypingNow = pauseRemMs <= 0 && typedChars < (beat.text || '').length;
      const actors = beat.actors || [];
      for (const a of actors) {
        const isSpeaker = a.id === beat.speakerId;
        drawAnimatedStudioCutout(ctx, a.id, Math.round(W * (a.x ?? 0.5)), H - 8, {
          height: 268,
          facing: a.facing ?? 1,
          active: a.active !== false,
          emotion: a.emotion || 'neutral',
          typing: isSpeaker && isTypingNow,
          blinking: isSpeaker && blinkActiveT > 0,
          mouthOpen: isSpeaker ? mouthOpen : 0,
          actType: a.actType || 'none',
          actTimer: localT,
          manpu: a.manpu || null,
          rimColor: a.rimColor || null,
          t: globalT
        });
      }

      if (beat.callout && localT < 1.15) {
        drawMangaActionCallout(
          ctx,
          Math.round(W * beat.callout.x),
          Math.round(H * beat.callout.y),
          beat.callout.text,
          beat.callout.color,
          beat.callout.rot ?? -0.12,
          localT / 1.15
        );
      }

      if (beat.celebration && localT > 0.25) {
        drawAnamorphicGlint(ctx, W * 0.51, H * 0.34, Math.sin(Math.min(1, (localT - 0.25) / 1.2) * Math.PI), '#FFF5DC');
      }

      // Layer 2: Foreground Parallax Silhouettes (1.45x camera pan speed!)
      drawForegroundParallax(ctx, W, H, beat.sceneId || 'street_front', panX, globalT);
    }

    // Thematic Celebration Particles OR Defeat Desaturation Wash + Symbolic Corner Cracks!
    const pKind = beat.overrideParticles || script.themeParticles;
    if (isVictory && pKind) {
      drawCelebrationParticles(ctx, W, H, pKind, globalT);
    }
    if (!isVictory) {
      drawDefeatDesaturationWash(ctx, W, H, beat.desaturate ?? 0.85, globalT);
      if (beat.cracks) {
        drawSymbolicCornerCracks(ctx, W, H, Math.min(1, 0.4 + localT * 1.8));
      }
    }

    // Brief beat entry transition (slash wipe / cross dissolve)
    if (beat.transition && localT < 0.22) {
      drawCinemaTransition(ctx, W, H, beat.transition, localT / 0.22, null, beat.accent || '#FAD4A6');
    }
  }

  function tick(ts) {
    if (stopped) return;
    const rawDt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    // Slow-motion time dilation during defeat onset!
    const slowMoSec = !isVictory ? (script.openingImpact?.slowMoSec || 0.55) : 0;
    const timeScale = !isVictory && phase === 'beat' && beatIdx === 0 && beatT < slowMoSec ? 0.38 : 1.0;
    const dt = rawDt * timeScale;
    globalT += dt;
    phaseT += rawDt;

    // Random organic eye blink timer (every 2.6 - 4.4s for 115ms)
    if (blinkActiveT > 0) {
      blinkActiveT = Math.max(0, blinkActiveT - rawDt);
    } else {
      blinkTimer -= rawDt;
      if (blinkTimer <= 0) {
        blinkActiveT = 0.115;
        blinkTimer = 2.6 + Math.random() * 1.8;
      }
    }

    // Update phase transitions
    const impactDurSec = Math.max(0.1, (script.openingImpact?.durationMs || 140) / 1000);
    if (phase === 'impact') {
      if (!impactSfxFired) {
        impactSfxFired = true;
        triggerBeatSfx(script.openingImpact?.sfx || (isVictory ? 'victory_fanfare' : 'defeat_scratch'));
      }
      if (phaseT >= impactDurSec) {
        if (isVictory && script.cutIn) {
          phase = 'cutin';
          phaseT = 0;
        } else {
          enterBeat(0);
        }
      }
    } else if (phase === 'cutin') {
      if (!cutInSfxFired) {
        cutInSfxFired = true;
        sfx.animeCutIn();
      }
      if (phaseT >= (script.cutIn?.durationSec || 0.78)) {
        enterBeat(0);
      }
    } else if (phase === 'beat') {
      beatT += dt;
      const beat = script.beats[beatIdx];
      const fullText = beat.text || '';
      if (pauseRemMs > 0) {
        pauseRemMs = Math.max(0, pauseRemMs - rawDt * 1000);
        mouthOpen = 0;
        if (pauseRemMs <= 0 && textEl) {
          textEl.textContent = '';
          if (nextEl) nextEl.textContent = 'MENGETIK...';
        }
      } else if (typedChars < fullText.length) {
        typeAcc += rawDt * 44; // ~44 chars/sec snappy VN typewriter
        while (typeAcc >= 1 && typedChars < fullText.length) {
          typeAcc -= 1;
          typedChars++;
          const ch = fullText[typedChars - 1];
          if (ch === '.' || ch === '—') typeAcc -= 3.2; // natural cadence pause on ellipsis/dash
        }
        const curChar = fullText[Math.max(0, typedChars - 1)] || '';
        mouthOpen = /[aeiouAEIOU]/.test(curChar) ? 2 : /[a-zA-Z]/.test(curChar) ? 1 : 0;
        if (typedChars - lastBlipChar >= 3) {
          lastBlipChar = typedChars;
          const pitch = CHARACTER_STYLES[beat.speakerId]?.voicePitch || 410;
          sfx.voiceBlip(pitch);
        }
        if (textEl) textEl.textContent = fullText.slice(0, typedChars);
        if (typedChars >= fullText.length) {
          mouthOpen = 0;
          if (beatIdx === totalBeats - 1) {
            revealSummary();
          } else if (nextEl) {
            nextEl.textContent = 'LANJUT ▼';
          }
        }
      } else {
        mouthOpen = 0;
      }
    }

    // Smooth letterbox slide-in (narrower 34px dramatic defeat vs 20-22px heroic victory)
    const activeBeat = script.beats[beatIdx] || script.beats[0];
    const targetBar = phase === 'impact' ? 8 : (activeBeat?.letterboxPx || (isVictory ? 22 : 34));
    curBarH += (targetBar - curBarH) * Math.min(1, rawDt * 6.5);

    // Render Stage Canvas
    if (ctx) {
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      if (phase === 'impact') {
        drawImpactFreezeFrame(
          ctx,
          W,
          H,
          phaseT / impactDurSec,
          script.openingImpact?.word || (isVictory ? 'MENANG!!' : 'GAWAT!!'),
          script.openingImpact?.accent || (isVictory ? '#FAD4A6' : '#E85D5D')
        );
      } else if (phase === 'cutin' && script.cutIn) {
        const p = Math.min(1, phaseT / (script.cutIn.durationSec || 0.78));
        drawCinemaBackdrop(ctx, W, H, activeBeat.bg || 'bg_street', { zoom: 1.28, mood: 'sunset', t: globalT });
        drawAnimeSpeedLines(ctx, W, H, W / 2, H / 2, globalT, 'rgba(255, 224, 130, 0.34)', 38, 0.32);
        drawPersonaEyeCutIn(ctx, W, H, p, {
          portraitKey: script.cutIn.actor || 'awen',
          label: script.cutIn.label || 'SKAKMAT!!',
          accent: script.cutIn.accent || '#52B788',
          glint: true,
          yRatio: 0.45,
          bandRatio: 0.44
        });
      } else {
        renderBeatScene(activeBeat, beatT);
      }

      drawCinemaVignette(ctx, W, H, Math.round(curBarH));
      ctx.restore();
    }

    // Render Expressive VN Portrait Canvas (multi-state, random blink, vowel lip-sync, breathing bob!)
    if (portraitCanvas) {
      const pBeat = script.beats[beatIdx] || script.beats[0];
      const isTalking = phase === 'beat' && pauseRemMs <= 0 && typedChars < (pBeat.text || '').length;
      drawExpressivePortrait(
        portraitCanvas,
        pBeat.speakerId || 'awen',
        pBeat.speakerEmotion || 'neutral',
        isTalking,
        blinkActiveT > 0,
        { t: globalT, mouthOpen }
      );
    }

    rafId = requestAnimationFrame(tick);
  }

  function cleanup() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(rafId);
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('keydown', onKeyDown);
    }
  }

  rafId = requestAnimationFrame(tick);
  return cleanup;
}
