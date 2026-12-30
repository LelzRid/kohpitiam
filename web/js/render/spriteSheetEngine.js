// KOHPITIAM — Transparent Studio Cutout (Live2D-Style 2.5D) & Real Full-Body Sprite Sheet Engine!
// Loads alpha-transparent studio cutouts (assets/art/cutout_*.png) AND any real full-body sprite sheets
// or optional HR/VIP art portraits/cutouts registered in assets/sprites/manifest.json (zero 404 console spam!).

import { normalizeEmotion, registerManifestArt } from './pixelArtAtlas.js';

const CUTOUT_IDS = [
  'awen', 'pakhok', 'kaksiti', 'bryan', 'jukir',
  'ormas', 'engkong', 'ojol', 'mafia', 'ratna', 'darto'
];

export const LOADED_CUTOUTS = {};
export const LOADED_CUTOUT_STATES = {}; // { [charId]: { [emotion]: { srcPath, img } } }
export const LOADED_SPRITES = {}; // { [charId]: { idle?: { img, frames, frameW, frameH }, walk?: ..., run?: ... } }

function preloadCutouts() {
  if (typeof Image === 'undefined') return;
  for (const id of CUTOUT_IDS) {
    const img = new Image();
    img.src = `./assets/art/cutout_${id}.png`;
    LOADED_CUTOUTS[id] = img;
  }
}

export function applySpriteManifest(data) {
  const result = {
    sprites: 0,
    cutouts: 0,
    cutoutStates: 0,
    backgrounds: 0,
    portraits: 0,
    layers: 0,
    keyCgs: 0,
    portraitSheets: 0,
    portraitStates: 0
  };
  if (!data || typeof data !== 'object') return result;

  const chars = data.characters || {};
  for (const [charId, anims] of Object.entries(chars)) {
    if (!anims || typeof anims !== 'object') continue;
    LOADED_SPRITES[charId] = {};
    for (const [animName, meta] of Object.entries(anims)) {
      if (!meta || !meta.src) continue;
      const img = typeof Image !== 'undefined' ? new Image() : null;
      if (img) img.src = meta.src;
      LOADED_SPRITES[charId][animName] = { ...meta, img };
      result.sprites++;
    }
  }

  const art = data.art;
  if (art && typeof art === 'object') {
    const artStats = registerManifestArt(art);
    result.backgrounds = artStats.backgrounds;
    result.portraits = artStats.portraits;
    result.layers = artStats.layers;
    result.keyCgs = artStats.keyCgs;
    result.portraitSheets = artStats.portraitSheets;
    result.portraitStates = artStats.portraitStates;

    for (const [charId, src] of Object.entries(art.cutouts || {})) {
      if (typeof src !== 'string' || !src || LOADED_CUTOUTS[charId]) continue;
      const img = typeof Image !== 'undefined' ? new Image() : null;
      if (img) img.src = src;
      LOADED_CUTOUTS[charId] = img;
      result.cutouts++;
    }

    // Optional per-expression stage cutouts: art.cutoutStates[charId][emotion] = src
    for (const [charId, emoMap] of Object.entries(art.cutoutStates || {})) {
      if (!emoMap || typeof emoMap !== 'object') continue;
      if (!LOADED_CUTOUT_STATES[charId]) LOADED_CUTOUT_STATES[charId] = {};
      for (const [emo, src] of Object.entries(emoMap)) {
        if (typeof src !== 'string' || !src) continue;
        const key = emo.toLowerCase();
        if (LOADED_CUTOUT_STATES[charId][key]?.srcPath === src) continue;
        const img = typeof Image !== 'undefined' ? new Image() : null;
        if (img) img.src = src;
        LOADED_CUTOUT_STATES[charId][key] = { srcPath: src, img };
        result.cutoutStates++;
      }
    }
  }

  return result;
}

async function loadSpriteManifest() {
  try {
    if (typeof fetch !== 'function') return;
    const res = await fetch('./assets/sprites/manifest.json', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    applySpriteManifest(data);
  } catch {
    // Manifest optional when no raw sheets have been added yet
  }
}

preloadCutouts();
loadSpriteManifest();

export function getStudioCutout(charId, emotion = null) {
  if (emotion) {
    const states = LOADED_CUTOUT_STATES[charId];
    if (states) {
      const raw = String(emotion).toLowerCase();
      const norm = normalizeEmotion(raw);
      const entry = states[raw] || states[norm];
      if (entry?.img && entry.img.complete && entry.img.naturalWidth > 0) {
        return entry.img;
      }
    }
  }
  const img = LOADED_CUTOUTS[charId];
  if (img && img.complete && img.naturalWidth > 0) return img;
  return null;
}

export function getCustomSpriteEntry(charId, preferAnim = 'idle') {
  const entry = LOADED_SPRITES[charId];
  if (!entry) return null;
  const order = preferAnim === 'run'
    ? ['run', 'walk', 'sheet', 'idle']
    : preferAnim === 'walk'
      ? ['walk', 'run', 'sheet', 'idle']
      : ['idle', 'walk', 'sheet', 'run'];
  for (const k of order) {
    const item = entry[k];
    if (item && item.img && item.img.complete && item.img.naturalWidth > 0) {
      return item;
    }
  }
  return null;
}

// Render a real user-generated Full-Body Sprite Sheet (auto-animated frames + wet reflection + shadow!)
export function drawCustomFullBodySprite(ctx, charId, x, y, opts = {}) {
  const {
    facing = 1,
    targetHeight = 86,
    walkPhase = 0,
    sprint = false,
    reflect = false,
    afterimage = false,
    lean = 0,
    rotation = 0,
    t = 0
  } = opts;

  const animPref = sprint ? 'run' : walkPhase !== 0 ? 'walk' : 'idle';
  const entry = getCustomSpriteEntry(charId, animPref);
  if (!entry) return false;

  const frames = Math.max(1, entry.frames || 1);
  const fw = entry.frameW || Math.floor(entry.img.naturalWidth / frames);
  const fh = entry.frameH || entry.img.naturalHeight;
  const fIdx = frames > 1
    ? (((Math.floor(Math.abs(walkPhase) * (sprint ? 1.4 : 0.9)) % frames) + frames) % frames)
    : 0;

  const drawH = targetHeight;
  const drawW = drawH * (fw / fh);
  // Subtle organic squash/bob when single-frame full-body sprite is moving
  const singleBob = frames === 1 && walkPhase !== 0 ? Math.abs(Math.sin(walkPhase)) * (sprint ? 5 : 2.8) : 0;
  const breath = frames === 1 && walkPhase === 0 ? Math.sin(t * 2.6 + x * 0.02) * 0.015 : 0;

  // Wet-asphalt mirrored reflection
  if (reflect) {
    ctx.save();
    ctx.translate(x, y + 4);
    ctx.scale(facing, -0.4);
    ctx.globalAlpha = 0.22;
    ctx.drawImage(entry.img, fIdx * fw, 0, fw, fh, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
  }

  // Dash ghost afterimages
  if (afterimage) {
    for (let g = 2; g >= 1; g--) {
      ctx.save();
      ctx.translate(x - facing * g * 16, y - singleBob);
      ctx.rotate(lean);
      ctx.scale(facing, 1);
      ctx.globalAlpha = 0.18 / g;
      ctx.drawImage(entry.img, fIdx * fw, 0, fw, fh, -drawW / 2, -drawH, drawW, drawH);
      ctx.restore();
    }
  }

  // Ground contact shadow
  ctx.save();
  const sh = ctx.createRadialGradient(x, y + 2, 2, x, y + 2, drawW * 0.42);
  sh.addColorStop(0, 'rgba(18, 10, 6, 0.45)');
  sh.addColorStop(1, 'rgba(18, 10, 6, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(x, y + 2, Math.max(8, drawW * 0.4), 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y - singleBob);
  if (rotation) ctx.rotate(rotation);
  else if (lean) ctx.rotate(lean);
  ctx.scale(facing * (1 - breath * 0.5), 1 + breath);
  ctx.drawImage(entry.img, fIdx * fw, 0, fw, fh, -drawW / 2, -drawH, drawW, drawH);
  ctx.restore();
  return true;
}

// ============================================================
// ANIME MANPU (漫符) EXPRESSION OVERLAYS — Drawn in Crisp Cel-Shaded Anime Vector!
// (Anger Vein, Glossy Sweatdrop, Shock Bolts, Gloom Lines, Kirakira Sparkles, JoJo ゴゴゴ, Heart, Exclaim!)
// ============================================================
export function drawAnimeManpu(ctx, type, x, y, t, scale = 1) {
  if (!type) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (type === 'anger_vein') {
    // Crisp pulsing crimson 4-arc anime cross-pop anger mark (warm #2A1A14 outline)
    const pulse = 0.92 + Math.abs(Math.sin(t * 14)) * 0.2;
    ctx.scale(pulse, pulse);
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass === 0 ? '#2A1A14' : '#C93B3B';
      ctx.lineWidth = pass === 0 ? 5.2 : 2.6;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(sx * 4, sy * 13);
        ctx.quadraticCurveTo(sx * 4, sy * 4, sx * 13, sy * 4);
        ctx.stroke();
      }
    }
  } else if (type === 'sweatdrop') {
    // Crisp translucent sky-blue anime teardrop sliding gently down
    const drop = (((t * 1.1) % 1) + 1) % 1;
    const dy = Math.round(drop * 14);
    ctx.globalAlpha = drop > 0.8 ? (1 - drop) * 5 : 1;
    ctx.translate(0, dy);
    const g = ctx.createLinearGradient(0, -13, 0, 11);
    g.addColorStop(0, '#E6F4FF');
    g.addColorStop(0.5, '#8CB8DE');
    g.addColorStop(1, '#4E7AA8');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#2A1A14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.bezierCurveTo(9, -1, 10, 10, 0, 12);
    ctx.bezierCurveTo(-10, 10, -9, -1, 0, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 250, 240, 0.88)';
    ctx.beginPath();
    ctx.ellipse(-2.5, 2, 2, 4, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'shock_bolts') {
    // Crisp golden-cream shock spikes radiating around head
    const jitter = Math.round(Math.sin(t * 42) * 1.5);
    ctx.strokeStyle = '#2A1A14';
    ctx.fillStyle = '#FAD4A6';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const ang = -2.35 + i * 0.56;
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(15 + jitter, -3);
      ctx.lineTo(31 + jitter, -6);
      ctx.lineTo(27 + jitter, 0);
      ctx.lineTo(40 + jitter, -2);
      ctx.lineTo(22 + jitter, 5);
      ctx.lineTo(25 + jitter, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (type === 'gloom_lines') {
    // Nostalgic vertical slate-blue gloom stripes (ASFTU style)
    ctx.strokeStyle = 'rgba(140, 184, 222, 0.68)';
    ctx.lineWidth = 2.2;
    for (let i = -3; i <= 3; i++) {
      const lx = i * 8;
      const drop = Math.round((((t * 42 + Math.abs(i) * 11) % 16) + 16) % 16);
      ctx.beginPath();
      ctx.moveTo(lx, -14 + Math.round(drop * 0.35));
      ctx.lineTo(lx, 18 + drop);
      ctx.stroke();
    }
  } else if (type === 'sparkle') {
    // Clean 4-point golden-cream kirakira pixel stars (no harsh neon bloom)
    for (let i = 0; i < 3; i++) {
      const p = (((t * 0.95 + i * 0.33) % 1) + 1) % 1;
      const sx = Math.round((i - 1) * 20 + Math.sin(t * 3 + i * 2) * 4);
      const sy = Math.round(10 - p * 30);
      const sz = Math.sin(p * Math.PI) * 10;
      if (sz > 1.2) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = i % 2 === 0 ? '#FFF1C9' : '#F5B841';
        ctx.strokeStyle = '#2A1A14';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const r = k % 2 === 0 ? sz : sz * 0.26;
          const a = (k * Math.PI) / 4;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (type === 'menacing') {
    // Poetic ASFTU brooding tension wisps & quiet dark-indigo aura (replaces JoJo katakana!)
    for (let i = 0; i < 4; i++) {
      const p = (((t * 0.65 + i * 0.25) % 1) + 1) % 1;
      const wx = Math.round((i - 1.5) * 14 + Math.sin(t * 4.5 + i * 1.9) * 5);
      const wy = Math.round(24 - p * 40);
      const wr = Math.max(2, Math.sin(p * Math.PI) * 7);
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.62;
      ctx.fillStyle = i % 2 === 0 ? '#4A426E' : '#2A1A14';
      ctx.fillRect(Math.round(wx - wr * 0.5), Math.round(wy - wr), Math.round(wr), Math.round(wr * 2));
    }
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#D94E8A';
    ctx.strokeStyle = '#2A1A14';
    ctx.lineWidth = 2;
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.strokeText('...', 0, 2);
    ctx.fillText('...', 0, 2);
  } else if (type === 'heart') {
    const bob = Math.round(Math.sin(t * 4.5) * 3);
    const sc = 0.94 + Math.sin(t * 6) * 0.08;
    ctx.translate(0, bob);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#E86A7A';
    ctx.strokeStyle = '#2A1A14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-13, -2, -12, -13, -4, -12);
    ctx.bezierCurveTo(-1, -12, 0, -8, 0, -6);
    ctx.bezierCurveTo(0, -8, 1, -12, 4, -12);
    ctx.bezierCurveTo(12, -13, 13, -2, 0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (type === 'exclaim') {
    const pop = 1 + Math.abs(Math.sin(t * 9)) * 0.12;
    ctx.scale(pop, pop);
    ctx.fillStyle = '#FAD4A6';
    ctx.strokeStyle = '#2A1A14';
    ctx.lineWidth = 3.5;
    ctx.font = '900 26px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('!', 0, 8);
    ctx.fillText('!', 0, 8);
  } else if (type === 'cloud_gloom') {
    // Tiny hovering comedy raincloud with pixel drizzle right above the character's head
    const bob = Math.round(Math.sin(t * 3.2) * 2.5);
    ctx.translate(0, bob);
    ctx.fillStyle = '#1D1D2E';
    ctx.fillRect(-20, -10, 40, 14);
    ctx.fillRect(-14, -16, 26, 10);
    ctx.fillStyle = '#4B5B78';
    ctx.fillRect(-18, -8, 36, 10);
    ctx.fillRect(-12, -14, 22, 8);
    ctx.fillStyle = '#7084A6';
    ctx.fillRect(-10, -13, 14, 3);
    // Falling pixel rain drops under tiny cloud
    ctx.fillStyle = '#8CB8DE';
    for (let i = -2; i <= 2; i++) {
      const drop = Math.round((((t * 48 + Math.abs(i) * 9) % 16) + 16) % 16);
      ctx.fillRect(i * 6, 5 + drop, 2, 5);
    }
  } else if (type === 'head_steam') {
    // White comedy anime steam puffs popping out from a flustered/defeated head
    for (let i = 0; i < 4; i++) {
      const p = (((t * 1.35 + i * 0.25) % 1) + 1) % 1;
      const side = i % 2 === 0 ? -1 : 1;
      const sx = Math.round(side * (10 + p * 18));
      const sy = Math.round(4 - p * 28);
      const sz = Math.max(4, Math.round((1 - p * 0.4) * 10));
      ctx.globalAlpha = (1 - p) * 0.88;
      ctx.fillStyle = '#2A1A14';
      ctx.fillRect(sx - sz / 2 - 1, sy - sz / 2 - 1, sz + 2, sz + 2);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
    }
  } else if (type === 'ellipsis') {
    const dotCount = (Math.floor(t * 2.4) % 3) + 1;
    ctx.fillStyle = '#F4E7CB';
    ctx.strokeStyle = '#2A1A14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-22, -12, 44, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2A1A14';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('.'.repeat(dotCount), 0, 3);
  }
  ctx.restore();
}

// ============================================================
// LIVE2D-STYLE TRANSPARENT STANDING STUDIO ANIME CHARACTER (Persona 5 × Hades × Ace Attorney!)
// Stands SEAMLESSLY inside the scene with ZERO square box, kinetic anticipation/overshoot acting,
// dynamic colored anime rim lighting, and cel-shaded Manpu expression overlays!
// ============================================================
export function drawAnimatedStudioCutout(ctx, charId, x, bottomY, opts = {}) {
  const {
    height = 315,
    facing = 1,          // 1 = natural, -1 = mirrored horizontally
    active = true,
    emotion = 'neutral', // 'neutral' | 'happy' | 'angry' | 'shock' | 'sad' | 'smug' (+ 'worried' | 'determined')
    typing = false,
    blinking = false,
    mouthOpen = 0,       // 0 = closed, 1 = half, 2 = wide vowel
    slideAmt = 0,        // 1 -> 0 entrance slide overshoot
    actType = 'none',    // 'none' | 'lunge' | 'recoil' | 'hop' | 'slump' | 'smug_lean'
    actTimer = 99,       // seconds since current beat began
    manpu = null,        // 'anger_vein' | 'sweatdrop' | 'shock_bolts' | 'gloom_lines' | 'sparkle' | 'menacing' | 'heart' | 'exclaim' | 'ellipsis'
    rimColor = null,     // optional scene-matched rim tint override
    rotation = 0,
    scaleMul = 1,
    t = 0
  } = opts;

  const img = getStudioCutout(charId, emotion);
  if (!img) return false;

  const normEmo = normalizeEmotion(emotion);
  const iw = img.naturalWidth || 400;
  const ih = img.naturalHeight || 400;
  const drawH = Math.round(height * scaleMul);
  const drawW = Math.round(drawH * (iw / ih));

  // Living breathing bob, vowel-synced talking pulse, and kinetic anime acting!
  const breathY = Math.sin(t * 2.2 + (facing > 0 ? 0 : 1.7)) * 0.011;
  const breathBobPx = Math.sin(t * 2.2 + (facing > 0 ? 0 : 1.7)) * 2.2;
  const breathX = -breathY * 0.5;
  const talkPhase = active && typing
    ? (mouthOpen >= 2 ? 0.95 : mouthOpen === 1 ? 0.55 : Math.abs(Math.sin(t * 14)) * 0.35)
    : 0;
  const talkPulseY = talkPhase * 3.8;
  const talkSquash = talkPhase * 0.014;
  const blinkMicroDip = active && blinking ? 1.2 : 0;

  // Kinetic acting curve (Anticipation -> Snap Action -> Elastic Settle)
  let actX = 0;
  let actY = 0;
  let actRot = 0;
  let actScaleX = 0;
  let actScaleY = 0;
  if (active && actTimer < 1.2) {
    if (actType === 'lunge') {
      const p = Math.min(1, actTimer / 0.42);
      const wave = p < 0.2 ? -Math.sin((p / 0.2) * Math.PI) * 12 : Math.sin(((p - 0.2) / 0.8) * Math.PI) * 24;
      actX = facing * wave;
      actRot = facing * (p < 0.2 ? -0.032 : Math.sin(((p - 0.2) / 0.8) * Math.PI) * 0.052);
      actScaleX = p >= 0.2 ? Math.sin(((p - 0.2) / 0.8) * Math.PI) * 0.045 : -0.025;
      actScaleY = -actScaleX * 0.55;
    } else if (actType === 'recoil') {
      const decay = Math.exp(-actTimer * 5.2);
      actX = -facing * decay * 26 + Math.sin(t * 68) * decay * 8;
      actY = -decay * 8;
      actRot = -facing * decay * 0.1;
      actScaleX = -decay * 0.04;
      actScaleY = decay * 0.05;
    } else if (actType === 'hop' || actType === 'celebrate_hop') {
      // Anticipation crouch (0..0.18) -> joyful spring jump -> elastic squash landing!
      const p = Math.min(1, actTimer / 0.68);
      if (p < 0.18) {
        const cp = p / 0.18;
        actY = cp * 8;
        actScaleX = cp * 0.06;
        actScaleY = -cp * 0.065;
      } else if (p < 0.78) {
        const jp = (p - 0.18) / 0.6;
        const jump = Math.sin(jp * Math.PI);
        actY = -jump * 26;
        actScaleY = jump * 0.065;
        actScaleX = -jump * 0.045;
      } else {
        const lp = (p - 0.78) / 0.22;
        const sq = Math.sin(lp * Math.PI);
        actY = sq * 5;
        actScaleX = sq * 0.055;
        actScaleY = -sq * 0.05;
      }
    } else if (actType === 'slump') {
      const p = Math.min(1, actTimer / 0.7);
      actY = p * 12;
      actRot = -facing * p * 0.028;
      actScaleY = -p * 0.025;
    } else if (actType === 'despair_shiver') {
      // Recoil slump downward + ongoing comedy despair tremble!
      const p = Math.min(1, actTimer / 0.5);
      actY = p * 18;
      actX = Math.sin(t * 44) * 2.4;
      actRot = -facing * p * 0.04;
      actScaleY = -p * 0.04;
      actScaleX = p * 0.025;
    } else if (actType === 'smug_lean') {
      const p = Math.min(1, actTimer / 0.5);
      actRot = -facing * (0.035 * Math.sin(p * Math.PI * 0.5));
      actScaleX = 0.02 * p;
      actScaleY = 0.02 * p;
    }
  }

  const angryShakeX = active && (normEmo === 'angry' || normEmo === 'shock') ? Math.sin(t * 54) * (normEmo === 'shock' ? 6 : 2.6) : 0;
  const worryShiver = active && normEmo === 'sad' ? Math.sin(t * 28) * 1.2 : 0;
  const swayRot = active
    ? (normEmo === 'smug' ? -0.025 * facing : normEmo === 'angry' ? 0.024 * facing : Math.sin(t * 1.7) * 0.008)
    : Math.sin(t * 1.3) * 0.005;
  const enterPop = active ? Math.sin(slideAmt * Math.PI) * 0.055 : 0;
  const dimScale = active ? 1.0 : 0.92;
  const yDrop = active ? (normEmo === 'sad' ? 8 : 0) : 14;

  const finalX = Math.round(x + actX + angryShakeX + worryShiver);
  const finalY = Math.round(bottomY + yDrop + actY + breathBobPx - talkPulseY + blinkMicroDip);

  ctx.save();
  ctx.globalAlpha = 1.0;
  if (!active && 'filter' in ctx) {
    ctx.filter = 'brightness(0.56) saturate(0.72)';
  }
  ctx.translate(finalX, finalY);
  ctx.rotate((rotation || swayRot) + actRot);
  ctx.scale(
    facing * dimScale * (1 + breathX + enterPop + actScaleX - talkSquash * 0.45),
    dimScale * (1 + breathY - enterPop * 0.45 + actScaleY + talkSquash)
  );

  // Restrained nostalgic atmospheric rim light behind active speaker (ASFTU style)
  if (active) {
    const rimCol =
      rimColor ||
      (normEmo === 'angry' || normEmo === 'shock' ? 'rgba(201, 59, 59, 0.36)' :
      normEmo === 'smug' ? 'rgba(217, 78, 138, 0.32)' :
      normEmo === 'sad' ? 'rgba(140, 184, 222, 0.34)' :
      'rgba(255, 216, 138, 0.36)');
    ctx.save();
    ctx.shadowColor = rimCol;
    ctx.shadowBlur = 18;
    ctx.drawImage(img, Math.round(-drawW / 2), -drawH, drawW, drawH);
    ctx.restore();
  }

  // Brief chromatic recoil on shock impact
  if (normEmo === 'shock' || (actType === 'recoil' && actTimer < 0.28)) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.26;
    ctx.drawImage(img, Math.round(-drawW / 2) - 5, -drawH, drawW, drawH);
    ctx.drawImage(img, Math.round(-drawW / 2) + 5, -drawH, drawW, drawH);
    ctx.restore();
  }

  ctx.drawImage(img, Math.round(-drawW / 2), -drawH, drawW, drawH);
  ctx.restore();

  // Render crisp pixel-aligned Anime Manpu beside the active speaker's head
  if (active && manpu) {
    const centeredTop = manpu === 'gloom_lines' || manpu === 'cloud_gloom' || manpu === 'head_steam';
    const manpuOffsetX = centeredTop ? 0 : (facing > 0 ? drawW * 0.26 : -drawW * 0.26);
    const rawManpuY = finalY - drawH * (centeredTop ? 0.9 : 0.76);
    const manpuY = Math.round(Math.max(44, Math.min(bottomY - 56, rawManpuY)));
    drawAnimeManpu(ctx, manpu, Math.round(finalX + manpuOffsetX), manpuY, t, Math.max(0.82, scaleMul));
  }
  return true;
}
