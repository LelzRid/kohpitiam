// KOHPITIAM — Shared Hi-Bit Pixel Art Visual & Game-Feel Toolkit for All 12 Minigames
// Follows ART_STYLE.md: A Space for the Unbound (Indonesia nostalgia & lighting) x Stardew Valley (warm wood & tactile polish)

import {
  drawPixelUiIcon,
  getPixelUiIconUrl,
  mapEmojiToPixelIcon,
  PIXEL_UI_ICON_IDS
} from './pixelArtAtlas.js';

// ============================================================
// 1. MASTER WARM OUTLINE & 5 LOCKED INDONESIAN MOOD PALETTES
// ============================================================

export const WARM_OUTLINE = {
  primary: '#2A1A14',   // Deep Espresso — NEVER pure #000000!
  secondary: '#472B1F', // Aged Teak inner sel-out
  woodMid: '#7A4A28',   // Stardew wood bevel
  woodHi: '#A86E3E',    // Warm wood highlight
  woodFrame: '#4A2B18', // Outer teak frame
  night: '#1D1D2E',     // Soft deep indigo for night/rain/bank
  shadowWarm: 'rgba(42, 26, 20, 0.38)',
  shadowCool: 'rgba(24, 28, 48, 0.46)',
  cream: '#F4E7CB',
  paper: '#E8D5AE',
  brass: '#D9A441',
  goldBright: '#FAD4A6'
};

export const MG_PALETTES = {
  dawn: {
    id: 'dawn',
    skyTop: '#2B3E63',
    skyMid: '#6E7DA2',
    horizon: '#E89B6C',
    cloud: '#FAD4A6',
    shadowArch: '#2A2538',
    lantern: '#F5B841',
    outline: WARM_OUTLINE.primary,
    contactShadow: WARM_OUTLINE.shadowWarm,
    tint: 'rgba(232, 155, 108, 0.12)',
    godRay: 'rgba(250, 212, 166, 0.16)'
  },
  morning: {
    id: 'morning',
    skyTop: '#5E8AB4',
    skyMid: '#B8D4DE',
    horizon: '#FFF1C2',
    cloud: '#FFF8E4',
    shadowArch: '#3A241A',
    lantern: '#F2BE4B',
    outline: WARM_OUTLINE.primary,
    contactShadow: WARM_OUTLINE.shadowWarm,
    tint: 'rgba(255, 232, 168, 0.10)',
    godRay: 'rgba(255, 241, 194, 0.18)'
  },
  golden: {
    id: 'golden',
    skyTop: '#4A426E',
    skyMid: '#C86452',
    horizon: '#F2A65A',
    cloud: '#FFD88A',
    shadowArch: '#3B2938',
    lantern: '#FFD166',
    outline: WARM_OUTLINE.primary,
    contactShadow: WARM_OUTLINE.shadowWarm,
    tint: 'rgba(232, 126, 56, 0.18)',
    godRay: 'rgba(255, 216, 138, 0.22)'
  },
  night: {
    id: 'night',
    skyTop: '#182238',
    skyMid: '#243452',
    horizon: '#3C5173',
    cloud: '#8CB8DE',
    shadowArch: '#141B2D',
    lantern: '#FFCA5C',
    outline: WARM_OUTLINE.night,
    contactShadow: WARM_OUTLINE.shadowCool,
    tint: 'rgba(20, 32, 58, 0.34)',
    godRay: 'rgba(140, 184, 222, 0.12)'
  },
  bank: {
    id: 'bank',
    skyTop: '#1E2836',
    skyMid: '#2A394C',
    horizon: '#4E2B1E',
    cloud: '#90B4D8',
    shadowArch: '#17202C',
    lantern: '#F4DC9A',
    outline: WARM_OUTLINE.night,
    contactShadow: WARM_OUTLINE.shadowCool,
    tint: 'rgba(22, 34, 52, 0.24)',
    godRay: 'rgba(244, 220, 154, 0.16)'
  }
};

export function getMoodPalette(mood = 'morning') {
  return MG_PALETTES[mood] || MG_PALETTES.morning;
}

// ============================================================
// 2. CRISP PIXEL CANVAS HELPER & OFFSCREEN LAYER CACHING
// ============================================================

export function snapPx(v, step = 1) {
  if (step <= 1) return Math.round(Number(v) || 0);
  return Math.round((Number(v) || 0) / step) * step;
}

export function configureCrispPixelCtx(ctx) {
  if (!ctx) return ctx;
  ctx.imageSmoothingEnabled = false;
  if ('webkitImageSmoothingEnabled' in ctx) ctx.webkitImageSmoothingEnabled = false;
  if ('mozImageSmoothingEnabled' in ctx) ctx.mozImageSmoothingEnabled = false;
  return ctx;
}

export function setupPixelCanvas(canvas, logicalW = 820, logicalH = 430) {
  if (!canvas) return null;
  const w = snapPx(logicalW);
  const h = snapPx(logicalH);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  configureCrispPixelCtx(ctx);
  return { ctx, W: w, H: h };
}

export function createLayerCache() {
  const store = new Map();
  return {
    getOrBake(key, width, height, drawFn) {
      const w = snapPx(width);
      const h = snapPx(height);
      const cacheKey = `${key}:${w}x${h}`;
      const existing = store.get(cacheKey);
      if (existing) return existing;
      if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
        return null;
      }
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      configureCrispPixelCtx(octx);
      if (octx && typeof drawFn === 'function') {
        drawFn(octx, w, h);
      }
      store.set(cacheKey, off);
      return off;
    },
    has(key, width, height) {
      return store.has(`${key}:${snapPx(width)}x${snapPx(height)}`);
    },
    clear() {
      store.clear();
    },
    size() {
      return store.size;
    }
  };
}

// ============================================================
// 3. PROCEDURAL PIXEL ART TEXTURES & BAYER 4x4 DITHERING
// ============================================================

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

function hash2d(x, y, seed = 17) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

export function drawOrderedDither(ctx, x, y, w, h, color, density = 0.5, pixelSize = 2) {
  if (!ctx || density <= 0) return;
  const px = Math.max(1, snapPx(pixelSize));
  const x0 = snapPx(x);
  const y0 = snapPx(y);
  const cols = Math.ceil(w / px);
  const rows = Math.ceil(h / px);
  const threshold = Math.max(0, Math.min(1, density)) * 16;
  ctx.save();
  ctx.fillStyle = color;
  for (let r = 0; r < rows; r++) {
    const bRow = BAYER_4X4[r & 3];
    for (let c = 0; c < cols; c++) {
      if (bRow[c & 3] < threshold) {
        ctx.fillRect(x0 + c * px, y0 + r * px, px, px);
      }
    }
  }
  ctx.restore();
}

export function drawWarmPixelFrame(ctx, x, y, w, h, opts = {}) {
  const {
    fill = '#38261B',
    border = WARM_OUTLINE.woodFrame,
    bevel = WARM_OUTLINE.woodHi,
    outline = WARM_OUTLINE.primary,
    shadow = true
  } = opts;
  const rx = snapPx(x);
  const ry = snapPx(y);
  const rw = snapPx(w);
  const rh = snapPx(h);
  ctx.save();
  if (shadow) {
    ctx.fillStyle = WARM_OUTLINE.shadowWarm;
    ctx.fillRect(rx + 3, ry + 4, rw, rh);
  }
  ctx.fillStyle = outline;
  ctx.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);
  ctx.fillStyle = border;
  ctx.fillRect(rx, ry, rw, rh);
  ctx.fillStyle = bevel;
  ctx.fillRect(rx + 2, ry + 2, rw - 4, 2);
  ctx.fillRect(rx + 2, ry + 2, 2, rh - 4);
  ctx.fillStyle = fill;
  ctx.fillRect(rx + 4, ry + 4, Math.max(0, rw - 8), Math.max(0, rh - 8));
  ctx.restore();
}

export function drawWoodGrainTexture(ctx, x, y, w, h, opts = {}) {
  const {
    base = '#6B3F24',
    dark = '#4A2B18',
    light = '#8C5834',
    plankH = 22,
    px = 2
  } = opts;
  const x0 = snapPx(x);
  const y0 = snapPx(y);
  ctx.save();
  ctx.fillStyle = base;
  ctx.fillRect(x0, y0, w, h);

  const plankCount = Math.ceil(h / plankH);
  for (let p = 0; p < plankCount; p++) {
    const py = y0 + p * plankH;
    // Slight per-plank tone shift
    ctx.fillStyle = p % 2 === 0 ? 'rgba(255, 226, 178, 0.05)' : 'rgba(42, 26, 20, 0.08)';
    ctx.fillRect(x0, py, w, plankH);

    // Top bevel highlight & bottom plank seam (warm espresso, never black)
    ctx.fillStyle = light;
    ctx.fillRect(x0, py + px, w, px);
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(x0, py + plankH - px, w, px);

    // Organic horizontal wood grain streaks & vertical joints
    const jointX = x0 + ((p * 137 + 64) % Math.max(80, w - 40));
    ctx.fillStyle = dark;
    ctx.fillRect(jointX, py, px, plankH);
    ctx.fillStyle = light;
    ctx.fillRect(jointX + px, py + px, px, plankH - px * 2);

    // Subtle nail dots near plank joints
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(jointX - 6, py + 5, px, px);
    ctx.fillRect(jointX - 6, py + plankH - 7, px, px);
    ctx.fillRect(jointX + 6, py + 5, px, px);
    ctx.fillRect(jointX + 6, py + plankH - 7, px, px);

    // Fiber grain lines
    for (let g = 0; g < 6; g++) {
      const gx = x0 + Math.floor(hash2d(p, g, 11) * Math.max(20, w - 50));
      const gy = py + 4 + ((g * 3) % Math.max(4, plankH - 8));
      const gw = 18 + Math.floor(hash2d(g, p, 29) * 44);
      ctx.fillStyle = g % 2 === 0 ? dark : light;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(snapPx(gx, px), snapPx(gy, px), snapPx(gw, px), px);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawKopitiamTilesTexture(ctx, x, y, w, h, opts = {}) {
  const {
    tileSize = 24,
    tileA = '#EBD9B7',
    tileB = '#2E7D63',
    accent = '#D4BC94',
    grout = '#5C3A21'
  } = opts;
  const x0 = snapPx(x);
  const y0 = snapPx(y);
  const ts = Math.max(12, snapPx(tileSize));
  ctx.save();
  ctx.fillStyle = grout;
  ctx.fillRect(x0, y0, w, h);

  const cols = Math.ceil(w / ts);
  const rows = Math.ceil(h / ts);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = x0 + c * ts;
      const ty = y0 + r * ts;
      const isJade = (r + c) % 2 === 1;
      ctx.fillStyle = isJade ? tileB : tileA;
      ctx.fillRect(tx + 1, ty + 1, ts - 2, ts - 2);

      // Subtle Peranakan corner diamond & tile shine
      ctx.fillStyle = isJade ? '#3E9B7C' : '#F6ECD4';
      ctx.fillRect(tx + 2, ty + 2, ts - 5, 2);
      ctx.fillStyle = isJade ? '#215E49' : accent;
      ctx.fillRect(tx + 2, ty + ts - 4, ts - 4, 2);

      const mid = snapPx(ts / 2);
      ctx.fillStyle = isJade ? '#52B788' : '#C8AE82';
      ctx.fillRect(tx + mid - 2, ty + mid - 2, 4, 4);
    }
  }
  ctx.restore();
}

export function drawWetAsphaltTexture(ctx, x, y, w, h, opts = {}) {
  const {
    base = '#322938',
    wet = '#243452',
    reflectWarm = '#E0A84B',
    reflectCool = '#8CB8DE',
    px = 2
  } = opts;
  const x0 = snapPx(x);
  const y0 = snapPx(y);
  ctx.save();
  ctx.fillStyle = base;
  ctx.fillRect(x0, y0, w, h);

  // Pixel aggregate speckle
  const cols = Math.ceil(w / (px * 4));
  const rows = Math.ceil(h / (px * 4));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rnd = hash2d(c, r, 73);
      if (rnd > 0.72) {
        ctx.fillStyle = rnd > 0.88 ? '#4A3E52' : '#251D2B';
        ctx.fillRect(x0 + c * px * 4, y0 + r * px * 4, px, px);
      }
    }
  }

  // Wet puddle pools with horizontal pixel light reflections
  for (let i = 0; i < 4; i++) {
    const pxPos = x0 + Math.floor(((i + 0.4) / 4) * w);
    const pyPos = y0 + Math.floor((0.25 + (i % 2) * 0.42) * h);
    const pw = Math.min(w * 0.28, 72 + (i % 3) * 24);
    const ph = 14 + (i % 2) * 8;
    ctx.fillStyle = wet;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(snapPx(pxPos - pw / 2, px), snapPx(pyPos, px), snapPx(pw, px), snapPx(ph, px));

    // Broken streetlamp reflection lines
    ctx.globalAlpha = 0.48;
    ctx.fillStyle = i % 2 === 0 ? reflectWarm : reflectCool;
    for (let s = 0; s < 3; s++) {
      ctx.fillRect(
        snapPx(pxPos - pw * 0.34 + s * 10, px),
        snapPx(pyPos + 3 + s * 4, px),
        snapPx(pw * 0.42 - s * 6, px),
        px
      );
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawAgedLedgerPaperTexture(ctx, x, y, w, h, opts = {}) {
  const {
    base = '#F4E7CB',
    edge = '#E2CBA0',
    ruleLine = 'rgba(122, 74, 40, 0.24)',
    marginLine = 'rgba(200, 75, 49, 0.36)',
    rowH = 22
  } = opts;
  const x0 = snapPx(x);
  const y0 = snapPx(y);
  ctx.save();
  ctx.fillStyle = base;
  ctx.fillRect(x0, y0, w, h);

  // Aged border vignette dither
  drawOrderedDither(ctx, x0, y0, w, 12, edge, 0.45, 2);
  drawOrderedDither(ctx, x0, y0 + h - 12, w, 12, edge, 0.55, 2);

  // Vintage Indonesian ledger horizontal lines & red margin rule
  ctx.fillStyle = ruleLine;
  for (let ly = y0 + rowH; ly < y0 + h - 8; ly += rowH) {
    ctx.fillRect(x0 + 8, ly, w - 16, 1);
  }
  ctx.fillStyle = marginLine;
  ctx.fillRect(x0 + 36, y0 + 6, 2, h - 12);

  // Subtle tea-stain / paper grain specks
  for (let i = 0; i < 24; i++) {
    const sx = x0 + Math.floor(hash2d(i, 3, 91) * Math.max(8, w - 16)) + 8;
    const sy = y0 + Math.floor(hash2d(i, 9, 91) * Math.max(8, h - 16)) + 8;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(138, 92, 48, 0.14)' : 'rgba(92, 58, 33, 0.08)';
    ctx.fillRect(snapPx(sx, 2), snapPx(sy, 2), 2, 2);
  }
  ctx.restore();
}

// ============================================================
// 4. 3-LAYER DEPTH PIPELINE (BG + SHADOWED OBJECTS + LIGHTING/FG)
// ============================================================

export function drawContactShadow(ctx, x, y, rx = 18, ry = 6, mood = 'morning') {
  const pal = getMoodPalette(mood);
  ctx.save();
  ctx.fillStyle = pal.contactShadow;
  ctx.beginPath();
  ctx.ellipse(snapPx(x), snapPx(y), Math.max(4, snapPx(rx)), Math.max(2, snapPx(ry)), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawAtmosphereOverlay(ctx, W, H, timeSec = 0, opts = {}) {
  const {
    mood = 'morning',
    godRays = false,
    rain = false,
    steam = false,
    bokeh = false,
    dust = false,
    lanterns = [],
    criticalIntensity = 0 // 0..1 when timer <= urgentSec
  } = opts;
  const pal = getMoodPalette(mood);
  ctx.save();

  // Mood ambient tint
  ctx.fillStyle = pal.tint;
  ctx.fillRect(0, 0, W, H);

  // Diagonal sunlight / window god rays
  if (godRays) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const shift = Math.sin(timeSec * 0.45) * 8;
    const grd = ctx.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, pal.godRay);
    grd.addColorStop(1, 'rgba(255, 241, 194, 0)');
    ctx.fillStyle = grd;
    for (let i = 0; i < 3; i++) {
      const bx = snapPx(W * (0.14 + i * 0.3) + shift);
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 76, 0);
      ctx.lineTo(bx - 28, H);
      ctx.lineTo(bx - 110, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Warm / muted lantern halos
  if (lanterns.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const lp of lanterns) {
      const pulse = 0.85 + Math.sin(timeSec * 2.4 + (lp.phase || 0)) * 0.15;
      const rad = Math.max(20, snapPx((lp.r || 64) * pulse));
      const g = ctx.createRadialGradient(lp.x, lp.y, 4, lp.x, lp.y, rad);
      g.addColorStop(0, lp.color || 'rgba(255, 202, 92, 0.48)');
      g.addColorStop(0.55, 'rgba(232, 136, 53, 0.18)');
      g.addColorStop(1, 'rgba(232, 136, 53, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(snapPx(lp.x - rad), snapPx(lp.y - rad), rad * 2, rad * 2);
    }
    ctx.restore();
  }

  // Floating golden dust motes
  if (dust) {
    ctx.fillStyle = mood === 'night' ? 'rgba(140, 184, 222, 0.48)' : 'rgba(255, 241, 194, 0.52)';
    for (let i = 0; i < 18; i++) {
      const mx = snapPx(((i * 97 + timeSec * (8 + (i % 4) * 3)) % W + W) % W, 2);
      const my = snapPx(((i * 53 - timeSec * (6 + (i % 3) * 4) + Math.sin(timeSec + i) * 10) % H + H) % H, 2);
      ctx.fillRect(mx, my, 2, 2);
    }
  }

  // Night / street warm bokeh dots
  if (bokeh) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 9; i++) {
      const bx = snapPx(((i * 113 + 42) % (W - 40)) + 20);
      const by = snapPx(22 + (i % 3) * 28 + Math.sin(timeSec * 1.4 + i) * 4);
      const br = 6 + (i % 3) * 4;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 202, 92, 0.22)' : 'rgba(232, 136, 53, 0.16)';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Rising pixel coffee / boiler steam wisps
  if (steam) {
    ctx.fillStyle = 'rgba(248, 241, 226, 0.26)';
    for (let i = 0; i < 10; i++) {
      const p = (((timeSec * 0.42 + i * 0.13) % 1) + 1) % 1;
      const sx = snapPx((W * (0.15 + (i % 5) * 0.18)) + Math.sin(timeSec * 2 + i) * 8, 2);
      const sy = snapPx(H - 18 - p * 84, 2);
      const sz = p < 0.5 ? 6 : 8;
      ctx.globalAlpha = (1 - p) * 0.34;
      ctx.fillRect(sx, sy, sz, sz - 2);
    }
    ctx.globalAlpha = 1;
  }

  // Slanted crisp pixel rain streaks
  if (rain) {
    ctx.fillStyle = 'rgba(140, 184, 222, 0.52)';
    for (let i = 0; i < 42; i++) {
      const rx = snapPx((((i * 61) - timeSec * 180) % W + W) % W, 2);
      const ry = snapPx((((i * 43) + timeSec * 420) % H + H) % H, 2);
      ctx.fillRect(rx, ry, 2, 6);
      ctx.fillRect(rx - 2, ry + 6, 2, 6);
    }
  }

  // Pulsing red-amber tension vignette when timer is critical
  if (criticalIntensity > 0.01) {
    const pulse = 0.65 + Math.abs(Math.sin(timeSec * 8.5)) * 0.35;
    const alpha = Math.min(0.62, criticalIntensity * pulse * 0.58);
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72);
    vg.addColorStop(0, 'rgba(201, 59, 59, 0)');
    vg.addColorStop(0.75, `rgba(180, 38, 38, ${(alpha * 0.55).toFixed(3)})`);
    vg.addColorStop(1, `rgba(128, 20, 20, ${alpha.toFixed(3)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.restore();
}

export function createThreeLayerScene(canvas, logicalW = 820, logicalH = 430, mood = 'morning') {
  const setup = setupPixelCanvas(canvas, logicalW, logicalH);
  const cache = createLayerCache();
  return {
    W: setup ? setup.W : logicalW,
    H: setup ? setup.H : logicalH,
    mood,
    cache,
    render(timeSec, { drawBg, drawEntities, drawFg, feel = null, atmosphere = null } = {}) {
      if (!setup || !setup.ctx) return;
      const { ctx, W, H } = setup;
      configureCrispPixelCtx(ctx);
      ctx.clearRect(0, 0, W, H);

      const shake = feel ? feel.getShakeOffset() : { x: 0, y: 0 };
      ctx.save();
      ctx.translate(snapPx(shake.x), snapPx(shake.y));

      // Layer 0: Atmospheric Background (often blitted from offscreen cache)
      if (typeof drawBg === 'function') drawBg(ctx, W, H, cache, getMoodPalette(mood));

      // Layer 1: Interactive objects + contact shadows
      if (typeof drawEntities === 'function') drawEntities(ctx, W, H, timeSec, feel);

      // Layer 2: Foreground, lighting, particles, floating numbers & critical vignette
      if (typeof drawFg === 'function') drawFg(ctx, W, H, timeSec);
      if (atmosphere) drawAtmosphereOverlay(ctx, W, H, timeSec, { mood, ...atmosphere });
      if (feel) feel.render(ctx, W, H);

      ctx.restore();
    }
  };
}

// ============================================================
// 5. GAME FEEL ENGINE (ANTICIPATION, HITSTOP, SHAKE, SQUASH, PARTICLES, FLOATING TEXT)
// ============================================================

export function createGameFeelEngine() {
  let hitstopMs = 0;
  let shakeX = 0;
  let shakeY = 0;
  let shakeTime = 0;
  let shakeDuration = 0.16;
  const squashes = new Map();       // id -> { sx, sy, t, dur }
  const anticipations = [];         // { delayMs, onReady, onWindup }
  const particles = [];
  const floats = [];

  return {
    // Schedule short pre-action wind-up (45..80ms) before impact/action fires
    scheduleAnticipation(delayMs, onFire, onWindup = null) {
      const wait = Math.max(30, Math.min(120, Number(delayMs) || 55));
      if (typeof onWindup === 'function') onWindup();
      anticipations.push({ leftMs: wait, onFire });
    },

    // Freeze action simulation briefly (40..90ms) on crisp impacts
    triggerHitstop(ms = 60) {
      hitstopMs = Math.max(hitstopMs, Math.max(40, Math.min(90, Number(ms) || 60)));
    },

    // Directional damped camera impulse
    triggerDirectionalShake(dx = 6, dy = 2, durationSec = 0.18) {
      shakeX = Number(dx) || 0;
      shakeY = Number(dy) || 0;
      shakeDuration = Math.max(0.06, Number(durationSec) || 0.18);
      shakeTime = shakeDuration;
    },

    // Elastic squash-and-stretch impulse per entity/button key
    triggerSquash(id = 'main', sx = 1.22, sy = 0.82, durationSec = 0.22) {
      squashes.set(String(id), { sx, sy, t: 0, dur: Math.max(0.08, durationSec) });
    },

    sampleSquash(id = 'main') {
      const s = squashes.get(String(id));
      if (!s) return { sx: 1, sy: 1 };
      const p = Math.min(1, s.t / s.dur);
      const decay = Math.exp(-p * 5.2) * Math.cos(p * Math.PI * 2.2);
      return {
        sx: 1 + (s.sx - 1) * decay,
        sy: 1 + (s.sy - 1) * decay
      };
    },

    spawnParticles(x, y, preset = 'spark', count = 10) {
      const paletteByPreset = {
        spark: ['#FFF1C9', '#F5B841', '#E88835'],
        dust: ['#E8D5AE', '#CBB79C', '#9E8568'],
        paper: ['#FFF9EB', '#F4E7CB', '#D9A441'],
        good: ['#8BF5CB', '#52B788', '#FAD4A6'],
        bad: ['#FF9C9C', '#E85D5D', '#F2A65A'],
        steam: ['#FFF8E8', '#E8DEC8', '#CBD5E1'],
        electric: ['#BAE6FD', '#38BDF8', '#FAD4A6']
      };
      const cols = paletteByPreset[preset] || paletteByPreset.spark;
      const n = Math.max(1, Math.min(36, count));
      for (let i = 0; i < n; i++) {
        const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.65;
        const spd = preset === 'dust' || preset === 'steam'
          ? 24 + Math.random() * 55
          : 75 + Math.random() * 145;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (preset === 'paper' ? 65 : 35),
          gravity: preset === 'steam' ? -45 : preset === 'paper' ? 140 : 340,
          size: preset === 'paper' ? 5 : 3 + (i % 2) * 2,
          col: cols[i % cols.length],
          life: 0.34 + Math.random() * 0.28,
          maxLife: 0.62,
          preset
        });
      }
    },

    spawnFloatNumber(x, y, text, color = '#FAD4A6', opts = {}) {
      floats.push({
        x,
        y,
        text: String(text),
        color,
        outline: opts.outline || WARM_OUTLINE.primary,
        size: opts.size || 15,
        vy: opts.vy || -48,
        life: opts.duration || 0.72,
        maxLife: opts.duration || 0.72
      });
    },

    // Advances FX timers; returns simDt (0 during hitstop so impacts feel punchy!)
    step(rawDt) {
      const dt = Math.max(0, Math.min(0.08, Number(rawDt) || 0));
      const dtMs = dt * 1000;

      // Resolve scheduled anticipation triggers
      for (let i = anticipations.length - 1; i >= 0; i--) {
        anticipations[i].leftMs -= dtMs;
        if (anticipations[i].leftMs <= 0) {
          const fn = anticipations[i].onFire;
          anticipations.splice(i, 1);
          if (typeof fn === 'function') fn();
        }
      }

      if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - dt);
      }

      for (const [key, s] of squashes.entries()) {
        s.t += dt;
        if (s.t >= s.dur) squashes.delete(key);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i];
        f.life -= dt;
        if (f.life <= 0) {
          floats.splice(i, 1);
          continue;
        }
        f.y += f.vy * dt;
        f.vy *= 0.94;
      }

      if (hitstopMs > 0) {
        if (dtMs <= hitstopMs) {
          hitstopMs -= dtMs;
          return 0;
        }
        const remainingDt = (dtMs - hitstopMs) / 1000;
        hitstopMs = 0;
        return remainingDt;
      }
      return dt;
    },

    getShakeOffset() {
      if (shakeTime <= 0) return { x: 0, y: 0 };
      const ratio = shakeTime / shakeDuration;
      const osc = Math.sin(ratio * Math.PI * 5);
      return {
        x: shakeX * ratio * osc,
        y: shakeY * ratio * osc
      };
    },

    isHitstopped() {
      return hitstopMs > 0;
    },

    getCounts() {
      return {
        particles: particles.length,
        floats: floats.length,
        squashes: squashes.size,
        anticipations: anticipations.length
      };
    },

    render(ctx) {
      if (!ctx) return;
      ctx.save();
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
        const px = snapPx(p.x);
        const py = snapPx(p.y);
        const sz = snapPx(p.size);
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(px - 1, py - 1, sz + 2, sz + 2);
        ctx.fillStyle = p.col;
        ctx.fillRect(px, py, sz, sz);
      }
      ctx.globalAlpha = 1;

      for (const f of floats) {
        const alpha = Math.max(0, Math.min(1, f.life / (f.maxLife * 0.45)));
        ctx.globalAlpha = alpha;
        ctx.font = `800 ${f.size}px "JetBrains Mono", Consolas, monospace`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = f.outline;
        ctx.strokeText(f.text, snapPx(f.x), snapPx(f.y));
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, snapPx(f.x), snapPx(f.y));
      }
      ctx.restore();
    }
  };
}

// ============================================================
// 6. DIEGETIC PIXEL ART TIMER BAR & COMBO METER (CANVAS + HTML)
// ============================================================

export function drawDiegeticTimerBar(ctx, x, y, w, h, ratio, opts = {}) {
  const {
    urgent = false,
    accent = 'gold',
    label = '',
    timeSec = 0
  } = opts;
  const rx = snapPx(x);
  const ry = snapPx(y);
  const rw = snapPx(w);
  const rh = Math.max(14, snapPx(h));
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));

  ctx.save();
  drawWarmPixelFrame(ctx, rx, ry, rw, rh, {
    fill: '#20130C',
    border: urgent ? '#8C2323' : WARM_OUTLINE.woodFrame,
    bevel: urgent ? '#F29494' : WARM_OUTLINE.brass,
    shadow: false
  });

  const innerX = rx + 4;
  const innerY = ry + 4;
  const innerW = Math.max(0, rw - 8);
  const innerH = Math.max(4, rh - 8);
  const fillW = snapPx(innerW * clamped);

  if (fillW > 0) {
    const colMain = urgent
      ? (Math.sin(timeSec * 12) > 0 ? '#E85D5D' : '#C93B3B')
      : accent === 'cyan'
        ? '#45D19E'
        : '#D9A441';
    const colHi = urgent ? '#FFB0B0' : accent === 'cyan' ? '#A7F3D0' : '#FFF1C9';
    ctx.fillStyle = colMain;
    ctx.fillRect(innerX, innerY, fillW, innerH);
    ctx.fillStyle = colHi;
    ctx.fillRect(innerX, innerY, fillW, 2);
  }

  // Diegetic brass calibration notches every 10%
  ctx.fillStyle = 'rgba(42, 26, 20, 0.55)';
  for (let i = 1; i < 10; i++) {
    const nx = innerX + snapPx((innerW * i) / 10);
    ctx.fillRect(nx, innerY, 2, innerH);
  }

  if (label) {
    ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillText(label, rx + rw - 6, ry + rh - 3);
    ctx.fillStyle = urgent ? '#FFD6D6' : '#FFF8E4';
    ctx.fillText(label, rx + rw - 7, ry + rh - 4);
  }
  ctx.restore();
}

export function drawDiegeticComboMeter(ctx, x, y, combo, opts = {}) {
  const streak = Math.max(0, Math.floor(Number(combo) || 0));
  if (streak < 2 && !opts.showIdle) return;
  const scale = opts.squash || { sx: 1, sy: 1 };
  const tier = streak >= 6 ? 'fever' : streak >= 4 ? 'hot' : 'warm';
  const fill = tier === 'fever' ? '#7A2E1B' : tier === 'hot' ? '#5C3A21' : '#244A3A';
  const bevel = tier === 'fever' ? '#FFD166' : tier === 'hot' ? '#F5B841' : '#52B788';
  const textCol = tier === 'fever' ? '#FFF1C9' : tier === 'hot' ? '#FAD4A6' : '#8BF5CB';

  ctx.save();
  ctx.translate(snapPx(x), snapPx(y));
  ctx.scale(scale.sx, scale.sy);
  drawWarmPixelFrame(ctx, -64, -15, 128, 30, { fill, bevel, shadow: true });
  drawMinigamePixelIcon(ctx, tier === 'fever' ? 'fire' : 'star', -46, 0, 16);
  ctx.font = '800 12px "JetBrains Mono", Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = WARM_OUTLINE.primary;
  ctx.fillText(`COMBO x${streak}`, -32, 5);
  ctx.fillStyle = textCol;
  ctx.fillText(`COMBO x${streak}`, -33, 4);
  ctx.restore();
}

// ============================================================
// 7. DEDICATED MINIGAME PIXEL ICON HELPER (ZERO OS EMOJIS!)
// ============================================================

const MG_CUSTOM_ICON_PAINTERS = {
  scissors(c) {
    c.fillStyle = WARM_OUTLINE.primary;
    c.fillRect(2, 2, 12, 12);
    c.fillStyle = '#CBD5E1';
    c.fillRect(3, 3, 4, 2); c.fillRect(5, 5, 4, 2); c.fillRect(7, 7, 5, 2);
    c.fillRect(9, 3, 4, 2); c.fillRect(7, 5, 3, 2);
    c.fillStyle = '#D9A441';
    c.fillRect(3, 10, 4, 4); c.fillRect(9, 10, 4, 4);
    c.fillStyle = '#38261B';
    c.fillRect(4, 11, 2, 2); c.fillRect(10, 11, 2, 2);
  },
  whistle(c) {
    c.fillStyle = WARM_OUTLINE.primary;
    c.fillRect(2, 5, 12, 7);
    c.fillStyle = '#F5B841';
    c.fillRect(3, 6, 8, 5); c.fillRect(11, 7, 2, 3);
    c.fillStyle = '#FFF1C9';
    c.fillRect(4, 7, 5, 2);
    c.fillStyle = '#2A1A14';
    c.fillRect(6, 9, 2, 2);
  },
  gavel(c) {
    c.fillStyle = WARM_OUTLINE.primary;
    c.fillRect(2, 2, 8, 6); c.fillRect(6, 7, 7, 7);
    c.fillStyle = '#8C5128';
    c.fillRect(3, 3, 6, 4);
    c.fillStyle = '#D9A441';
    c.fillRect(4, 3, 1, 4); c.fillRect(7, 3, 1, 4);
    c.fillStyle = '#A86E3E';
    c.fillRect(7, 7, 2, 6); c.fillRect(9, 9, 3, 3);
  },
  rat(c) {
    c.fillStyle = WARM_OUTLINE.primary;
    c.fillRect(2, 5, 11, 8);
    c.fillStyle = '#94A3B8';
    c.fillRect(3, 6, 9, 6);
    c.fillStyle = '#F4A2B8';
    c.fillRect(4, 4, 2, 2); c.fillRect(9, 4, 2, 2); c.fillRect(12, 10, 3, 2);
    c.fillStyle = '#2A1A14';
    c.fillRect(5, 8, 1, 1); c.fillRect(8, 8, 1, 1);
  },
  broom(c) {
    c.fillStyle = WARM_OUTLINE.primary;
    c.fillRect(7, 1, 3, 9); c.fillRect(3, 9, 10, 6);
    c.fillStyle = '#A86E3E';
    c.fillRect(8, 2, 1, 7);
    c.fillStyle = '#E6B85C';
    c.fillRect(4, 10, 8, 4);
    c.fillStyle = '#C84B31';
    c.fillRect(4, 9, 8, 1);
  },
  qris(c) {
    c.fillStyle = WARM_OUTLINE.primary;
    c.fillRect(1, 1, 14, 14);
    c.fillStyle = '#FFF9EB';
    c.fillRect(2, 2, 12, 12);
    c.fillStyle = '#2A1A14';
    c.fillRect(3, 3, 4, 4); c.fillRect(9, 3, 4, 4); c.fillRect(3, 9, 4, 4);
    c.fillStyle = '#FFF9EB';
    c.fillRect(4, 4, 2, 2); c.fillRect(10, 4, 2, 2); c.fillRect(4, 10, 2, 2);
    c.fillStyle = '#C93B3B';
    c.fillRect(9, 9, 4, 4);
  },
  valve(c) {
    c.fillStyle = WARM_OUTLINE.primary;
    c.fillRect(2, 2, 12, 12);
    c.fillStyle = '#C93B3B';
    c.fillRect(3, 3, 10, 2); c.fillRect(3, 11, 10, 2);
    c.fillRect(3, 3, 2, 10); c.fillRect(11, 3, 2, 10);
    c.fillStyle = '#F5B841';
    c.fillRect(6, 6, 4, 4);
    c.fillRect(7, 4, 2, 8); c.fillRect(4, 7, 8, 2);
  },
  magnifier(c) {
    c.fillStyle = WARM_OUTLINE.primary;
    c.fillRect(2, 2, 9, 9); c.fillRect(9, 9, 5, 5);
    c.fillStyle = '#D9A441';
    c.fillRect(3, 3, 7, 7);
    c.fillStyle = '#9BD4F5';
    c.fillRect(4, 4, 5, 5);
    c.fillStyle = '#FFFFFF';
    c.fillRect(5, 5, 2, 1);
    c.fillStyle = '#7A4A28';
    c.fillRect(10, 10, 3, 3);
  },
  pickup(c) {
    c.fillStyle = WARM_OUTLINE.primary;
    c.fillRect(1, 5, 14, 8);
    c.fillStyle = '#2E8B6A';
    c.fillRect(2, 6, 7, 5);
    c.fillStyle = '#F5B841';
    c.fillRect(9, 5, 5, 6);
    c.fillStyle = '#BAE6FD';
    c.fillRect(10, 6, 3, 2);
    c.fillStyle = '#472B1F';
    c.fillRect(3, 11, 3, 3); c.fillRect(10, 11, 3, 3);
  },
  stamp_ok(c) {
    c.fillStyle = WARM_OUTLINE.primary;
    c.fillRect(2, 2, 12, 12);
    c.fillStyle = '#2E8B6A';
    c.fillRect(3, 3, 10, 10);
    c.fillStyle = '#FFF9EB';
    c.fillRect(5, 8, 2, 2); c.fillRect(7, 9, 2, 2); c.fillRect(9, 6, 2, 3); c.fillRect(10, 5, 2, 2);
  },
  stamp_fake(c) {
    c.fillStyle = WARM_OUTLINE.primary;
    c.fillRect(2, 2, 12, 12);
    c.fillStyle = '#C93B3B';
    c.fillRect(3, 3, 10, 10);
    c.fillStyle = '#FFF9EB';
    c.fillRect(5, 5, 2, 2); c.fillRect(9, 5, 2, 2);
    c.fillRect(7, 7, 2, 2);
    c.fillRect(5, 9, 2, 2); c.fillRect(9, 9, 2, 2);
  }
};

export const MINIGAME_PIXEL_ICON_IDS = [
  ...new Set([...PIXEL_UI_ICON_IDS, ...Object.keys(MG_CUSTOM_ICON_PAINTERS)])
];

const MG_ICON_CANVAS_CACHE = new Map();
const MG_ICON_URL_CACHE = new Map();

function getCustomMinigameIconCanvas(id) {
  if (!MG_CUSTOM_ICON_PAINTERS[id]) return null;
  if (MG_ICON_CANVAS_CACHE.has(id)) return MG_ICON_CANVAS_CACHE.get(id);
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  const cv = document.createElement('canvas');
  cv.width = 16;
  cv.height = 16;
  const c = cv.getContext('2d');
  configureCrispPixelCtx(c);
  if (c) MG_CUSTOM_ICON_PAINTERS[id](c);
  MG_ICON_CANVAS_CACHE.set(id, cv);
  return cv;
}

export function getMinigamePixelIconUrl(id) {
  if (MG_CUSTOM_ICON_PAINTERS[id]) {
    if (MG_ICON_URL_CACHE.has(id)) return MG_ICON_URL_CACHE.get(id);
    const cv = getCustomMinigameIconCanvas(id);
    const url = cv && typeof cv.toDataURL === 'function' ? cv.toDataURL('image/png') : '';
    if (url) MG_ICON_URL_CACHE.set(id, url);
    return url;
  }
  return getPixelUiIconUrl(id);
}

export function drawMinigamePixelIcon(ctx, id, x, y, size = 16) {
  if (!ctx) return;
  const customCv = getCustomMinigameIconCanvas(id);
  if (customCv) {
    ctx.save();
    configureCrispPixelCtx(ctx);
    const s = snapPx(size);
    ctx.drawImage(customCv, snapPx(x - s / 2), snapPx(y - s / 2), s, s);
    ctx.restore();
    return;
  }
  drawPixelUiIcon(ctx, id, snapPx(x), snapPx(y), snapPx(size));
}

export function renderMinigamePixelIcon(id, alt = '', size = 18, extraClass = '') {
  const url = getMinigamePixelIconUrl(id);
  const s = snapPx(size);
  const cls = extraClass ? `pixel-icon ${extraClass}` : 'pixel-icon';
  if (!url) return `<span class="${cls}" data-mg-icon="${id}" aria-hidden="true"></span>`;
  return `<img src="${url}" width="${s}" height="${s}" alt="${alt}" class="${cls}" data-mg-icon="${id}" />`;
}

export function resolveMinigameIconId(idOrEmoji) {
  if (MINIGAME_PIXEL_ICON_IDS.includes(idOrEmoji)) return idOrEmoji;
  const extraMap = {
    '✂️': 'scissors',
    '🦺': 'whistle',
    '⚖️': 'gavel',
    '🚚': 'pickup',
    '🧹': 'broom',
    '🔍': 'magnifier',
    '📋': 'ledger',
    '📱': 'qris',
    '⚡': 'bolt',
    '📸': 'camera',
    '🔥': 'fire',
    '🎬': 'star',
    '💸': 'coin',
    '🚫': 'stamp_fake',
    '🗑️': 'warning',
    '☣️': 'warning'
  };
  return extraMap[idOrEmoji] || mapEmojiToPixelIcon(idOrEmoji);
}
