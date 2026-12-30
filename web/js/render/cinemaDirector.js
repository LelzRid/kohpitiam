// KOHPITIAM — Studio Anime Cinematography & Film Direction Engine
// Inspired by A Space for the Unbound × Persona 5 × Makoto Shinkai × Ace Attorney
// 100% Real 32-Bit Studio Art + Cohesive 32-Bit Pixel Stage Sprites + True Film Camera Editing!

import { CHARACTER_STYLES, drawDetailedCharacter, getArtImage, getKeyCgImage, getSceneLayers } from './pixelArtAtlas.js';
import { drawAnimatedStudioCutout, drawCustomFullBodySprite } from './spriteSheetEngine.js';

export const easeOutCubic = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
export const easeOutExpo = (x) => (x >= 1 ? 1 : x <= 0 ? 0 : 1 - Math.pow(2, -10 * x));
export const easeInOutQuad = (x) => {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
};

// Locked Time-of-Day & Mood Palettes (ART_STYLE.md — A Space for the Unbound × Stardew Valley)
export const MOOD_PALETTES = {
  dawn: {
    skyTop: [43, 62, 99],        // #2B3E63
    skyMid: [110, 125, 162],     // #6E7DA2
    skyBot: [232, 155, 108],     // #E89B6C
    washTop: [43, 62, 99, 0.14],
    washBot: [232, 155, 108, 0.14],
    rayColor: [250, 212, 166, 0.17],
    dustColor: [250, 212, 166, 0.58],
    bokehColor: [245, 184, 65, 0.48],
    rimColor: 'rgba(250, 212, 166, 0.42)'
  },
  morning: {
    skyTop: [120, 165, 206],
    skyMid: [215, 218, 198],
    skyBot: [255, 241, 194],     // #FFF1C2
    washTop: [255, 241, 194, 0.1],
    washBot: [242, 190, 75, 0.08],
    rayColor: [255, 241, 194, 0.2],
    dustColor: [255, 241, 194, 0.6],
    bokehColor: [242, 190, 75, 0.44],
    rimColor: 'rgba(255, 241, 194, 0.44)'
  },
  sunset: {
    skyTop: [74, 66, 110],       // #4A426E
    skyMid: [200, 100, 82],      // #C86452
    skyBot: [242, 166, 90],      // #F2A65A
    washTop: [200, 100, 82, 0.15],
    washBot: [59, 41, 56, 0.22],
    rayColor: [255, 216, 138, 0.2],
    dustColor: [255, 216, 138, 0.64],
    bokehColor: [255, 202, 92, 0.54],
    rimColor: 'rgba(255, 216, 138, 0.48)'
  },
  hot: {
    skyTop: [148, 92, 62],
    skyMid: [224, 146, 82],
    skyBot: [255, 216, 138],
    washTop: [245, 178, 72, 0.2],
    washBot: [140, 58, 32, 0.14],
    rayColor: [255, 232, 162, 0.22],
    dustColor: [255, 224, 145, 0.6],
    bokehColor: [245, 184, 65, 0.42],
    rimColor: 'rgba(255, 216, 138, 0.48)'
  },
  rain: {
    skyTop: [24, 34, 56],        // #182238
    skyMid: [36, 52, 82],        // #243452
    skyBot: [60, 81, 115],       // #3C5173
    washTop: [24, 34, 56, 0.42],
    washBot: [36, 52, 82, 0.36],
    rayColor: [140, 184, 222, 0.12],
    dustColor: [140, 184, 222, 0.35],
    bokehColor: [255, 202, 92, 0.48],
    rimColor: 'rgba(140, 184, 222, 0.46)'
  },
  night: {
    skyTop: [24, 34, 56],        // #182238
    skyMid: [36, 52, 82],        // #243452
    skyBot: [48, 62, 92],
    washTop: [20, 30, 54, 0.46],
    washBot: [24, 34, 56, 0.38],
    rayColor: [140, 184, 222, 0.18],
    dustColor: [140, 184, 222, 0.48],
    bokehColor: [255, 202, 92, 0.62],
    rimColor: 'rgba(140, 184, 222, 0.44)'
  },
  court: {
    skyTop: [30, 40, 54],        // #1E2836
    skyMid: [44, 58, 78],
    skyBot: [78, 43, 30],        // #4E2B1E
    washTop: [22, 34, 52, 0.28],
    washBot: [30, 40, 54, 0.24],
    rayColor: [244, 220, 154, 0.22], // #F4DC9A banker spotlight
    dustColor: [244, 220, 154, 0.54],
    bokehColor: [82, 183, 136, 0.38], // #52B788 banker emerald glow
    rimColor: 'rgba(144, 180, 216, 0.48)' // #90B4D8 cool courtroom rim
  }
};

function lerpVal(a, b, p) {
  return a + (b - a) * p;
}

function lerpRgba(a, b, p) {
  const c = Math.max(0, Math.min(1, p));
  const r = Math.round(lerpVal(a[0], b[0], c));
  const g = Math.round(lerpVal(a[1], b[1], c));
  const bl = Math.round(lerpVal(a[2], b[2], c));
  const al = (a[3] !== undefined && b[3] !== undefined) ? lerpVal(a[3], b[3], c) : 1;
  return `rgba(${r}, ${g}, ${bl}, ${al.toFixed(3)})`;
}

function drawCoverLayer(ctx, img, W, H, effZoom, panX, panY) {
  const imgAspect = (img.naturalWidth || 960) / (img.naturalHeight || 540);
  const canvasAspect = W / H;
  let drawW, drawH;
  if (canvasAspect > imgAspect) {
    drawW = W * effZoom;
    drawH = drawW / imgAspect;
  } else {
    drawH = H * effZoom;
    drawW = drawH * imgAspect;
  }
  const maxPanX = Math.max(0, (drawW - W) * 0.48);
  const maxPanY = Math.max(0, (drawH - H) * 0.48);
  const clampedX = Math.round(Math.max(-maxPanX, Math.min(maxPanX, panX)));
  const clampedY = Math.round(Math.max(-maxPanY, Math.min(maxPanY, panY)));
  ctx.drawImage(
    img,
    Math.round(-drawW / 2 - clampedX),
    Math.round(-drawH / 2 - clampedY),
    Math.round(drawW),
    Math.round(drawH)
  );
  return { drawW, drawH, clampedX, clampedY };
}

function drawProceduralSkyLayer(ctx, W, H, palA, palB, blend, panX, t) {
  const skyG = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  skyG.addColorStop(0, lerpRgba([...palA.skyTop, 1], [...palB.skyTop, 1], blend));
  skyG.addColorStop(0.55, lerpRgba([...palA.skyMid, 1], [...palB.skyMid, 1], blend));
  skyG.addColorStop(1, lerpRgba([...palA.skyBot, 1], [...palB.skyBot, 1], blend));
  ctx.fillStyle = skyG;
  ctx.fillRect(-W / 2 - 20, -H / 2 - 20, W + 40, H + 40);

  // Soft pixel-snapped nostalgic tropical clouds drifting slowly at 0.25x parallax
  ctx.fillStyle = 'rgba(255, 241, 206, 0.18)';
  for (let i = 0; i < 4; i++) {
    const cx = Math.round((((i * 250 + t * (5 + i * 1.4) - panX * 0.25) % (W + 180)) + (W + 180)) % (W + 180) - W / 2 - 90);
    const cy = Math.round(-H * 0.34 + (i % 3) * 32);
    const cw = 90 + (i % 3) * 34;
    ctx.fillRect(cx, cy, cw, 12);
    ctx.fillRect(cx + 14, cy - 8, cw - 28, 10);
  }
}

export function drawCinemaCoffeeSteam(ctx, originX, originY, t, count = 5, scale = 1) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < count; i++) {
    const sp = (((t * 0.34 + i / count) % 1) + 1) % 1;
    const sx = Math.round(originX + Math.sin(t * 2.1 + i * 1.8) * 10 * sp * scale);
    const sy = Math.round(originY - sp * 68 * scale);
    const sr = Math.max(4, Math.round((6 + sp * 13) * scale));
    const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, sr);
    sg.addColorStop(0, `rgba(255, 245, 224, ${((1 - sp) * 0.28).toFixed(3)})`);
    sg.addColorStop(1, 'rgba(255, 245, 224, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCinemaDustMotes(ctx, W, H, t, color = 'rgba(255, 232, 165, 0.56)', count = 22) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const drift = (i % 2 === 0 ? 1 : -1) * Math.sin(t * (0.45 + (i % 4) * 0.12) + i * 1.9) * 26;
    const x = Math.round((((i * 53 + drift) % W) + W) % W);
    const y = Math.round((((H - ((t * (14 + (i % 3) * 6) + i * 37) % (H + 24))) % (H + 24)) + (H + 24)) % (H + 24) - 12);
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.9 + i * 2.1));
    const sz = i % 3 === 0 ? 3 : 2;
    ctx.globalAlpha = twinkle;
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.restore();
}

// ============================================================
// 1. CINEMATIC STUDIO BACKDROP (3-LAYER PARALLAX + COLOR GRADING + ATMOSPHERE!)
// ============================================================
export function drawCinemaBackdrop(ctx, W, H, imgKey, opts = {}) {
  const {
    sceneId = null,
    zoom = 1.06,
    panX = 0, // pixels in canvas space (-left, +right)
    panY = 0,
    rot = 0,
    mood = 'sunset', // 'dawn' | 'morning' | 'sunset' | 'rain' | 'night' | 'hot' | 'court'
    moodFrom = null,
    moodBlend = 1,
    enableGodRays = true,
    enableDust = true,
    t = 0
  } = opts;

  const resolvedScene =
    sceneId ||
    (imgKey === 'bg_street' ? 'street_front' : imgKey === 'bg_bank' ? 'bank_office' : 'kopitiam_dawn');
  const layers = getSceneLayers(resolvedScene);
  const fallbackImg = getArtImage(imgKey) || (imgKey === 'bg_bank' ? getArtImage('bg_dawn') : null);
  const palB = MOOD_PALETTES[mood] || MOOD_PALETTES.sunset;
  const palA = (moodFrom && MOOD_PALETTES[moodFrom]) ? MOOD_PALETTES[moodFrom] : palB;
  const blend = Math.max(0, Math.min(1, Number(moodBlend)));

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(W / 2), Math.round(H / 2));
  if (rot) ctx.rotate(rot);

  const rotBoost = rot ? 1 + Math.abs(Math.sin(rot)) * (W / H + 0.42) : 1;
  const effZoom = zoom * rotBoost;

  // LAYER 0 — FAR BACKGROUND / SKY (0.25x Parallax!)
  if (layers.sky) {
    drawCoverLayer(ctx, layers.sky, W, H, Math.max(1.04, effZoom * 0.96), panX * 0.25, panY * 0.25);
  } else {
    drawProceduralSkyLayer(ctx, W, H, palA, palB, blend, panX, t);
  }

  // LAYER 1 — MIDGROUND ARCHITECTURE (1.0x Parallax — custom layer OR seamless fallback to single backdrop!)
  const midImg = layers.mid || fallbackImg;
  if (midImg) {
    const { drawW, drawH, clampedX, clampedY } = drawCoverLayer(ctx, midImg, W, H, effZoom, panX, panY);

    // Living Environmental Lighting Anchored to the Studio Backdrops!
    if (imgKey === 'bg_dawn' || resolvedScene === 'kopitiam_dawn' || resolvedScene === 'pantry_night') {
      const pulse = 0.2 + Math.sin(t * 2.4) * 0.05;
      const lanterns = [[-0.4, -0.34], [-0.31, -0.28], [0.31, -0.28], [0.39, -0.34]];
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const [lx, ly] of lanterns) {
        const px = Math.round(lx * drawW - clampedX);
        const py = Math.round(ly * drawH - clampedY);
        const rad = Math.max(20, Math.round(drawW * 0.11));
        const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
        g.addColorStop(0, `rgba(255, 202, 92, ${(pulse + 0.14).toFixed(3)})`);
        g.addColorStop(0.5, `rgba(232, 136, 53, ${(pulse * 0.52).toFixed(3)})`);
        g.addColorStop(1, 'rgba(232, 136, 53, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
      ctx.restore();
      // Rising coffee steam curling up from the brass kopitiam kettle!
      drawCinemaCoffeeSteam(ctx, -0.37 * drawW - clampedX, -0.02 * drawH - clampedY, t, 5, Math.max(0.85, drawW / 960));
    } else if (imgKey === 'bg_street' || resolvedScene === 'street_front') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const lp = 0.22 + Math.sin(t * 2.9) * 0.05;
      for (const [lx, ly] of [[-0.4, 0.06], [-0.25, 0.06], [-0.17, 0.06], [-0.04, 0.06]]) {
        const px = Math.round(lx * drawW - clampedX);
        const py = Math.round(ly * drawH - clampedY);
        const rad = Math.max(16, Math.round(drawW * 0.075));
        const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
        g.addColorStop(0, `rgba(255, 202, 92, ${(lp + 0.12).toFixed(3)})`);
        g.addColorStop(1, 'rgba(232, 136, 53, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
      // Muted senja-harmonized rival neon shimmer on right edge (ART_STYLE.md #D94E8A / #4AC6B7)
      const np = 0.11 + Math.sin(t * 4.4) * 0.04;
      const nx = Math.round(0.32 * drawW - clampedX);
      const ny = Math.round(0.04 * drawH - clampedY);
      const nr = Math.round(drawW * 0.2);
      const ng = ctx.createRadialGradient(nx, ny, 8, nx, ny, nr);
      ng.addColorStop(0, `rgba(217, 78, 138, ${np.toFixed(3)})`);
      ng.addColorStop(0.55, `rgba(74, 198, 183, ${(np * 0.6).toFixed(3)})`);
      ng.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ng;
      ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
      ctx.restore();
    } else if (imgKey === 'bg_bank' || resolvedScene === 'bank_office') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const bp = 0.19 + Math.sin(t * 2.1) * 0.04;
      for (const [lx, ly, rScale] of [[-0.37, 0.16, 0.09], [0.24, 0.17, 0.09], [-0.03, 0.06, 0.065], [0.16, 0.06, 0.065]]) {
        const px = Math.round(lx * drawW - clampedX);
        const py = Math.round(ly * drawH - clampedY);
        const rad = Math.max(16, Math.round(drawW * rScale));
        const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
        g.addColorStop(0, `rgba(82, 183, 136, ${(bp + 0.08).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(244, 220, 154, ${(bp * 0.72).toFixed(3)})`);
        g.addColorStop(1, 'rgba(244, 220, 154, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
      const wp = 0.14 + Math.sin(t * 1.2) * 0.035;
      for (const [wx, wy] of [[-0.04, -0.14], [0.28, -0.16]]) {
        const px = Math.round(wx * drawW - clampedX);
        const py = Math.round(wy * drawH - clampedY);
        const rad = Math.max(24, Math.round(drawW * 0.16));
        const wg = ctx.createRadialGradient(px, py, 4, px, py, rad);
        wg.addColorStop(0, `rgba(244, 220, 154, ${wp.toFixed(3)})`);
        wg.addColorStop(1, 'rgba(244, 220, 154, 0)');
        ctx.fillStyle = wg;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
      ctx.restore();
    }
  }
  ctx.restore();

  // COLOR GRADING & VOLUMETRIC ATMOSPHERIC LIGHTING (Supports smooth moodFrom -> mood transitions!)
  ctx.save();
  const washG = ctx.createLinearGradient(0, 0, 0, H);
  washG.addColorStop(0, lerpRgba(palA.washTop, palB.washTop, blend));
  washG.addColorStop(1, lerpRgba(palA.washBot, palB.washBot, blend));
  ctx.fillStyle = washG;
  ctx.fillRect(0, 0, W, H);

  // Volumetric God Rays slanted from windows / sky!
  if (enableGodRays && mood !== 'rain') {
    const rayCol = lerpRgba(palA.rayColor, palB.rayColor, blend);
    const rayZero = rayCol.replace(/[\d.]+\)$/, '0)');
    const rayShift = Math.round(Math.sin(t * 0.45) * 18 - panX * 0.15);
    const shafts =
      mood === 'court'
        ? [[0.34, 0.56, 0.68, 0.24]]
        : mood === 'night'
          ? [[0.66, 0.88, 0.56, 0.26]]
          : [[0.14, 0.34, 0.52, 0.26], [0.54, 0.72, 0.88, 0.62]];
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const [x1, x2, x3, x4] of shafts) {
      const rg = ctx.createLinearGradient(W * ((x1 + x2) * 0.5) + rayShift, 0, W * ((x3 + x4) * 0.5) + rayShift, H);
      rg.addColorStop(0, rayCol);
      rg.addColorStop(1, rayZero);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(Math.round(W * x1 + rayShift), 0);
      ctx.lineTo(Math.round(W * x2 + rayShift), 0);
      ctx.lineTo(Math.round(W * x3 + rayShift), H);
      ctx.lineTo(Math.round(W * x4 + rayShift), H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Slanted Rain + Puddle Splashes OR Floating Dust Motes + Night Lantern Bokeh
  if (mood === 'rain') {
    drawCinemaRain(ctx, W, H, t, 74);
  } else {
    if (enableDust) {
      drawCinemaDustMotes(ctx, W, H, t, lerpRgba(palA.dustColor, palB.dustColor, blend), 20);
    }
    if (mood === 'night' || mood === 'sunset') {
      drawCinemaBokeh(ctx, W, H, t, lerpRgba(palA.bokehColor, palB.bokehColor, blend), mood === 'night' ? 16 : 12);
    }
  }
  ctx.restore();
}

export function drawCinemaRain(ctx, W, H, t, density = 64) {
  ctx.save();
  ctx.strokeStyle = 'rgba(195, 228, 255, 0.48)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < density; i++) {
    const rx = (((i * 47 - t * 210) % W) + W) % W;
    const ry = (((t * 580 + i * 37) % H) + H) % H;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 7, ry + 20);
    ctx.stroke();
  }
  // Tiny puddle splash ripples on lower wet street!
  ctx.strokeStyle = 'rgba(195, 228, 255, 0.34)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 8; i++) {
    const sp = (((t * 1.9 + i * 0.27) % 1) + 1) % 1;
    const sx = ((i * 127 + 50) % (W - 60)) + 30;
    const sy = H * 0.78 + (i % 3) * 16;
    ctx.globalAlpha = (1 - sp) * 0.65;
    ctx.beginPath();
    ctx.ellipse(sx, sy, Math.max(1, sp * 16), Math.max(0.5, sp * 4.5), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCinemaBokeh(ctx, W, H, t, color = 'rgba(255, 226, 150, 0.55)', count = 18) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = (((i * 67 + Math.sin(t * 0.65 + i * 1.4) * 34) % W) + W) % W;
    const y = (((H - ((t * 28 + i * 41) % (H + 40))) % (H + 40)) + (H + 40)) % (H + 40) - 20;
    const r = 2 + (i % 4) * 2.2;
    const g = ctx.createRadialGradient(x, y, 0.5, x, y, r * 2.2);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255, 226, 150, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCinemaVignette(ctx, W, H, barH = 14) {
  ctx.save();
  // Warm espresso lens vignette (ART_STYLE.md — tinted shadow, never flat black)
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.74);
  v.addColorStop(0, 'rgba(42, 26, 20, 0)');
  v.addColorStop(1, 'rgba(20, 13, 10, 0.54)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  // Crisp warm-espresso cinema letterbox bars (#140D0A) with subtle bronze inner edge on intense shots
  const bh = Math.round(Math.max(0, barH));
  if (bh > 0) {
    ctx.fillStyle = '#140D0A';
    ctx.fillRect(0, 0, W, bh);
    ctx.fillRect(0, H - bh, W, bh);
    if (bh >= 22) {
      ctx.fillStyle = 'rgba(217, 164, 65, 0.24)';
      ctx.fillRect(0, bh, W, 1);
      ctx.fillRect(0, H - bh - 1, W, 1);
    }
  }
  ctx.restore();
}

// Anamorphic Horizontal Anime Lens Flare (Subtle, Gorgeous Makoto Shinkai / Persona Glint!)
export function drawAnamorphicGlint(ctx, x, y, intensity = 1, color = '#fff7cc') {
  if (intensity <= 0.04) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = Math.min(1, intensity);
  // Wide razor-thin horizontal streak
  const hg = ctx.createLinearGradient(x - 110 * intensity, y, x + 110 * intensity, y);
  hg.addColorStop(0, 'rgba(255, 240, 180, 0)');
  hg.addColorStop(0.5, color);
  hg.addColorStop(1, 'rgba(255, 240, 180, 0)');
  ctx.fillStyle = hg;
  ctx.fillRect(x - 110 * intensity, y - 2.2, 220 * intensity, 4.4);

  // Crisp vertical cross-glint
  const vg = ctx.createLinearGradient(x, y - 38 * intensity, x, y + 38 * intensity);
  vg.addColorStop(0, 'rgba(255, 255, 255, 0)');
  vg.addColorStop(0.5, '#ffffff');
  vg.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = vg;
  ctx.fillRect(x - 1.5, y - 38 * intensity, 3, 76 * intensity);

  // Soft glowing core
  const cg = ctx.createRadialGradient(x, y, 1, x, y, 22 * intensity);
  cg.addColorStop(0, '#ffffff');
  cg.addColorStop(0.45, 'rgba(255, 224, 128, 0.65)');
  cg.addColorStop(1, 'rgba(255, 224, 128, 0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(2, 22 * intensity), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ============================================================
// 2. PERSONA 5 / DEMON SLAYER TIGHT STUDIO EYE-STRIP CUT-IN!
//    Uses the REAL high-res studio portrait cropped tightly on the expressive eyes!
// ============================================================
export function drawPersonaEyeCutIn(ctx, W, H, progress, opts = {}) {
  if (progress <= 0 || progress >= 1) return;
  const {
    portraitKey = 'awen',
    label = '',
    accent = '#ffd166',
    tint = null,
    glint = false,
    yRatio = 0.42,
    bandRatio = 0.29,
    angle = -0.055,
    fromRight = false
  } = opts;

  const img = getArtImage(`portrait_${portraitKey}`);
  const enter = progress < 0.18 ? easeOutExpo(progress / 0.18) : 1;
  const exit = progress > 0.82 ? 1 - easeOutCubic((progress - 0.82) / 0.18) : 1;
  const open = Math.max(0.02, Math.min(enter, exit));

  const bandH = H * bandRatio;
  const cy = H * yRatio;

  ctx.save();
  // Brief cinema backdrop dimming so the eye cut-in pops like Persona 5!
  ctx.fillStyle = `rgba(4, 7, 12, ${open * 0.42})`;
  ctx.fillRect(0, 0, W, H);

  ctx.translate(W / 2, cy);
  ctx.rotate(angle);
  ctx.scale(1, open);

  const bw = W * 1.24;
  const bh = bandH;

  // Clip inside razor-sharp diagonal band
  ctx.save();
  ctx.beginPath();
  ctx.rect(-bw / 2, -bh / 2, bw, bh);
  ctx.clip();

  // Deep atmospheric backing
  ctx.fillStyle = '#0c1018';
  ctx.fillRect(-bw / 2, -bh / 2, bw, bh);

  // REAL Studio Portrait cropped tightly on the expressive EYES & UPPER FACE — WALL-TO-WALL CINEMA FILL!
  if (img) {
    const iw = img.naturalWidth || 512;
    const ih = img.naturalHeight || 512;
    const zoom = 1.06 + progress * 0.14;
    const slideX = (1 - enter) * (fromRight ? 160 : -160) + (fromRight ? -progress * 24 : progress * 24);
    const srcY = ih * 0.17;
    const srcH = ih * 0.36;

    // 1. Seamless atmospheric color backing matched to accent (ZERO duplicate silhouette behind typography!)
    const bgG = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    bgG.addColorStop(0, '#0a0f16');
    bgG.addColorStop(0.5, '#191412');
    bgG.addColorStop(1, '#0a0f16');
    ctx.fillStyle = bgG;
    ctx.fillRect(-bw / 2, -bh / 2, bw, bh);

    // 2. Crisp hero eye-strip center focus with smooth feathered cinema edges!
    const drawH = bh * 1.24 * zoom;
    const drawW = drawH * (iw / srcH);
    const faceOffset = fromRight ? W * 0.14 : -W * 0.14;
    const fx = faceOffset + slideX;
    ctx.drawImage(img, 0, srcY, iw, srcH, fx - drawW / 2, -drawH / 2, drawW, drawH);

    // Soft feathered blends precisely across the portrait's left & right borders so there is NEVER a hard seam!
    const pLeft = fx - drawW / 2;
    const pRight = fx + drawW / 2;
    const fadeW = Math.min(95, drawW * 0.24);
    const fL = ctx.createLinearGradient(pLeft, 0, pLeft + fadeW, 0);
    fL.addColorStop(0, 'rgba(10, 15, 22, 1)');
    fL.addColorStop(1, 'rgba(10, 15, 22, 0)');
    ctx.fillStyle = fL;
    ctx.fillRect(pLeft - 2, -bh / 2, fadeW + 4, bh);

    const fR = ctx.createLinearGradient(pRight - fadeW, 0, pRight, 0);
    fR.addColorStop(0, 'rgba(10, 15, 22, 0)');
    fR.addColorStop(1, 'rgba(10, 15, 22, 1)');
    ctx.fillStyle = fR;
    ctx.fillRect(pRight - fadeW - 2, -bh / 2, fadeW + 4, bh);

    if (glint) {
      drawAnamorphicGlint(ctx, fx + 24, -4, Math.sin(progress * Math.PI) * 1.05, '#ffffff');
    }
  }

  if (tint) {
    ctx.fillStyle = tint;
    ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
  }

  // Sleek high-speed horizontal anime light streaks inside strip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let i = 0; i < 14; i++) {
    const ly = -bh / 2 + ((i + 0.5) / 14) * bh;
    const lx = -bw / 2 + (((progress * 2100 + i * 187) % (bw + 240)) - 240);
    ctx.fillRect(lx, ly, 120 + (i % 3) * 70, 1.8);
  }

  // Refined bold anime cinema title on the opposite side of the eyes!
  if (label) {
    ctx.font = '800 20px "Space Grotesk", sans-serif';
    ctx.textAlign = fromRight ? 'left' : 'right';
    const tx = fromRight ? -W * 0.43 : W * 0.43;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillText(label, tx + 2, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, tx, 7);
    // Thin crisp accent underline bar
    ctx.fillStyle = accent;
    const tw = Math.min(240, label.length * 12);
    ctx.fillRect(fromRight ? tx : tx - tw, 15, tw, 3);
  }

  ctx.restore();

  // Crisp gold/accent cinema frame borders (top & bottom razor edge)
  ctx.fillStyle = '#090b10';
  ctx.fillRect(-bw / 2, -bh / 2 - 5, bw, 5);
  ctx.fillRect(-bw / 2, bh / 2, bw, 5);
  ctx.fillStyle = accent;
  ctx.fillRect(-bw / 2, -bh / 2 - 2, bw, 2.5);
  ctx.fillRect(-bw / 2, bh / 2 - 0.5, bw, 2.5);

  ctx.restore();
}

// ============================================================
// 3. FULL-BLEED CINEMA CLOSE-UP SHOT OF REAL STUDIO ARTWORK
//    (Used for dramatic hero shots, villain reaction micro-cuts, & emotional epilogues!)
// ============================================================
export function drawStudioCloseUpShot(ctx, W, H, portraitKey, opts = {}) {
  const {
    progress = 0.5, // 0..1 within this shot
    zoomStart = 1.08,
    zoomEnd = 1.24,
    panX = 0,
    panY = -12,
    shake = 0,
    shock = false,
    warmGold = false,
    glint = false,
    t = 0
  } = opts;

  const img = getArtImage(`portrait_${portraitKey}`);
  const z = zoomStart + (zoomEnd - zoomStart) * easeOutCubic(progress);
  const sx = shake ? Math.sin(t * 72) * shake : 0;
  const sy = shake ? Math.cos(t * 64) * shake * 0.6 : 0;

  ctx.save();
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, W, H);

  if (img) {
    const iw = img.naturalWidth || 512;
    const ih = img.naturalHeight || 512;

    // 1. Blurred wide atmospheric backdrop sampled from the same studio portrait for 100% color harmony!
    ctx.save();
    ctx.globalAlpha = 0.52;
    const bgW = W * 1.2;
    const bgH = bgW * (ih / iw);
    ctx.drawImage(img, (W - bgW) / 2, (H - bgH) * 0.35, bgW, bgH);
    ctx.fillStyle = shock ? 'rgba(30, 6, 14, 0.58)' : 'rgba(8, 12, 18, 0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // 2. Crisp Center Studio Character Portrait with smooth dolly zoom & edge feathering!
    const drawH = H * 1.22 * z;
    const drawW = drawH * (iw / ih);
    const dx = W / 2 - drawW / 2 + panX + sx;
    const dy = H * 0.46 - drawH * 0.44 + panY + sy;

    if (shock) {
      // Subtle RGB Chromatic Split during anime shock recoil!
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.25;
      ctx.drawImage(img, dx - 5, dy, drawW, drawH);
      ctx.drawImage(img, dx + 5, dy, drawW, drawH);
      ctx.restore();
    }

    ctx.drawImage(img, dx, dy, drawW, drawH);

    // Seamless horizontal cinema vignette blending edges into the wide frame!
    const edgeL = ctx.createLinearGradient(0, 0, W * 0.34, 0);
    edgeL.addColorStop(0, 'rgba(6, 9, 14, 0.92)');
    edgeL.addColorStop(1, 'rgba(6, 9, 14, 0)');
    ctx.fillStyle = edgeL;
    ctx.fillRect(0, 0, W * 0.34, H);

    const edgeR = ctx.createLinearGradient(W * 0.66, 0, W, 0);
    edgeR.addColorStop(0, 'rgba(6, 9, 14, 0)');
    edgeR.addColorStop(1, 'rgba(6, 9, 14, 0.92)');
    ctx.fillStyle = edgeR;
    ctx.fillRect(W * 0.66, 0, W * 0.34, H);
  }

  if (shock) {
    // High-contrast anime dramatic shadow & subtle crimson impact rim
    const shG = ctx.createRadialGradient(W / 2, H / 2, H * 0.18, W / 2, H / 2, W * 0.62);
    shG.addColorStop(0, 'rgba(255, 255, 255, 0)');
    shG.addColorStop(1, 'rgba(185, 28, 28, 0.48)');
    ctx.fillStyle = shG;
    ctx.fillRect(0, 0, W, H);
  } else if (warmGold) {
    const gG = ctx.createLinearGradient(0, 0, W, H);
    gG.addColorStop(0, 'rgba(255, 215, 110, 0.16)');
    gG.addColorStop(1, 'rgba(255, 145, 55, 0.08)');
    ctx.fillStyle = gG;
    ctx.fillRect(0, 0, W, H);
    drawCinemaBokeh(ctx, W, H, t, 'rgba(255, 232, 148, 0.65)', 22);
  }

  if (glint) {
    const gp = Math.sin(Math.min(1, progress * 1.4) * Math.PI);
    drawAnamorphicGlint(ctx, W / 2 + 24 + panX, H * 0.36 + panY, gp * 1.15, '#ffffff');
  }

  ctx.restore();
}

// ============================================================
// 4. DIAGONAL ANIME SPLIT-SCREEN SHOWDOWN (REAL STUDIO PORTRAITS CLASHING!)
// ============================================================
export function drawDiagonalShowdown(ctx, W, H, leftKey, rightKey, progress, t, opts = {}) {
  const { leftAccent = '#45d19e', rightAccent = '#ff499e', rightShock = false } = opts;
  const imgL = getArtImage(`portrait_${leftKey}`);
  const imgR = getArtImage(`portrait_${rightKey}`);
  const slide = easeOutExpo(Math.min(1, progress * 2.5));
  const slant = 54;

  ctx.save();
  ctx.fillStyle = '#070a0f';
  ctx.fillRect(0, 0, W, H);

  // LEFT HALF — Hero pushing forward smoothly!
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(W / 2 + slant, 0); ctx.lineTo(W / 2 - slant, H); ctx.lineTo(0, H); ctx.closePath();
  ctx.clip();
  if (imgL) {
    const s = H * (1.28 + progress * 0.14);
    ctx.drawImage(imgL, W * 0.25 - s / 2 - (1 - slide) * 90, H * 0.45 - s * 0.45, s, s);
  }
  const gL = ctx.createLinearGradient(0, 0, W * 0.55, H);
  gL.addColorStop(0, `${leftAccent}22`);
  gL.addColorStop(1, 'rgba(6, 10, 14, 0.28)');
  ctx.fillStyle = gL;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // RIGHT HALF — Antagonist reacting!
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(W / 2 + slant, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W / 2 - slant, H); ctx.closePath();
  ctx.clip();
  if (imgR) {
    const s = H * (1.28 + progress * 0.16);
    const sh = rightShock ? Math.sin(t * 70) * 7 : 0;
    ctx.drawImage(imgR, W * 0.75 - s / 2 + (1 - slide) * 90 + sh, H * 0.45 - s * 0.45, s, s);
  }
  const gR = ctx.createLinearGradient(W * 0.45, 0, W, H);
  gR.addColorStop(0, 'rgba(6, 10, 14, 0.3)');
  gR.addColorStop(1, rightShock ? 'rgba(220, 38, 38, 0.35)' : `${rightAccent}28`);
  ctx.fillStyle = gR;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Blazing glowing razor diagonal clash divider!
  ctx.save();
  ctx.strokeStyle = '#070a0f'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(W / 2 + slant, -10); ctx.lineTo(W / 2 - slant, H + 10); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
  ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.moveTo(W / 2 + slant, -10); ctx.lineTo(W / 2 - slant, H + 10); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// ============================================================
// 5. COHESIVE 32-BIT PIXEL STAGE SPRITES (Matches Kopitiam Art Style + Wet-Street Reflections!)
// ============================================================
const STAGE_SPRITE_PRESETS = {
  awen: { shirt: '#2f7d5b', pants: '#252c35', skin: '#efc198', hair: '#1f1e22', apron: true, apronColor: '#6f4428', glasses: true },
  pakhok: { shirt: '#f4ebd9', pants: '#443326', skin: '#e5b389', hair: '#dde2e6', apron: true, apronColor: '#8c5128', glasses: true, mustache: true, personaId: 'pakhok' },
  kaksiti: { shirt: '#f2e7d2', pants: '#233832', skin: '#dda67c', hair: '#2a1f1a', apron: true, apronColor: '#cfa043', hijab: '#2a7b63' },
  bryan: { shirt: '#222632', pants: '#141720', skin: '#f0c59e', hair: '#5d3822', personaId: 'bryan_rival' },
  jukir: { shirt: '#ea6820', pants: '#29303b', skin: '#cf956a', hair: '#1f1a17', personaId: 'jukir_vest' },
  ormas: { shirt: '#d96b27', pants: '#1b1c20', skin: '#c98e64', hair: '#191919', mustache: true, personaId: 'ormas_boss' },
  darto: { shirt: '#7a5436', pants: '#2c2520', skin: '#d1986e', hair: '#2a2420', mustache: true, personaId: 'darto_sup' },
  engkong: { shirt: '#f2e5cb', pants: '#52493f', skin: '#e3b48c', hair: '#e4e8ec', glasses: true, mustache: true, personaId: 'engkong' },
  ojol: { shirt: '#229944', pants: '#1e252e', skin: '#d4a077', hair: '#1d1d1d', helmet: true, personaId: 'ojol' },
  mafia: { shirt: '#2c303a', pants: '#181c26', skin: '#e6b892', hair: '#181b22', personaId: 'mafia_boss' },
  ratna: { shirt: '#243554', pants: '#162238', skin: '#e6ba95', hair: '#221a16', glasses: true, personaId: 'ratna_bank' },
  warga_ibu: { shirt: '#ec4899', pants: '#3b2838', skin: '#dfa87f', hair: '#241c18', hijab: '#be185d' },
  warga_mhs: { shirt: '#0284c7', pants: '#334155', skin: '#f0c49e', hair: '#221c18', personaId: 'mahasiswa' }
};

export function drawStagePixelActor(ctx, charId, x, y, opts = {}) {
  const {
    facing = 1,
    scale = 1.15,
    walkPhase = 0,
    lean = 0,
    rotation = 0,
    reflect = false,
    afterimage = false,
    placard = null, // crisp pixel protest sign!
    whiteFlag = false,
    emote = null, // '!' | '?' | '...' (drawn cleanly in pixel speech bubble, NO raw emoji!)
    t = 0
  } = opts;

  const base = STAGE_SPRITE_PRESETS[charId] || STAGE_SPRITE_PRESETS.awen;
  const spriteOpts = { ...base, profile: true, sprint: Boolean(afterimage), walkPhase, scale: 1 };

  // Prefer real user-generated Full-Body Illustrated Sprite Sheet if present in assets/sprites/!
  const drewCustom = drawCustomFullBodySprite(ctx, charId, x, y, {
    facing,
    targetHeight: 68 * scale,
    walkPhase,
    sprint: Boolean(afterimage),
    reflect,
    afterimage,
    lean,
    rotation,
    t
  });

  if (!drewCustom) {
    // Wet-asphalt mirrored puddle reflection (A Space for the Unbound signature touch!)
    if (reflect) {
      ctx.save();
      ctx.translate(x, y + 5);
      ctx.scale(facing * scale, -scale * 0.42);
      ctx.globalAlpha = 0.22;
      drawDetailedCharacter(ctx, 0, 0, spriteOpts);
      ctx.restore();
    }

    // Anime dash motion afterimage ghosts!
    if (afterimage) {
      for (let g = 2; g >= 1; g--) {
        ctx.save();
        ctx.translate(x - facing * g * 15, y);
        ctx.rotate(lean);
        ctx.scale(facing * scale, scale);
        ctx.globalAlpha = 0.18 / g;
        drawDetailedCharacter(ctx, 0, 0, { ...spriteOpts, walkPhase: walkPhase - g * 0.7 });
        ctx.restore();
      }
    }
  }

  ctx.save();
  ctx.translate(x, y);
  if (rotation) ctx.rotate(rotation);
  else if (lean) ctx.rotate(lean);
  ctx.scale(facing * scale, scale);

  // Crisp pixel protest placard held neatly above actor!
  if (placard) {
    const sway = Math.sin(t * 10 + x * 0.05) * 2.5;
    ctx.fillStyle = '#5c3418';
    ctx.fillRect(6, -86 + sway, 2.8, 56);
    ctx.fillStyle = '#fbf2dc';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-24, -106 + sway, 62, 22, 3);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    if (facing < 0) ctx.scale(-1, 1);
    ctx.fillStyle = '#991b1b';
    ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(placard, facing < 0 ? -7 : 7, -92 + sway);
    ctx.restore();
  }

  // Crisp billowing little white flag of surrender!
  if (whiteFlag) {
    const wf = Math.sin(t * 20) * 4;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(8, -74, 2.5, 44);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(10, -73);
    ctx.quadraticCurveTo(22, -76 + wf, 34, -71 - wf);
    ctx.lineTo(33, -57 - wf);
    ctx.quadraticCurveTo(21, -60 + wf, 10, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (!drewCustom) {
    drawDetailedCharacter(ctx, 0, 0, spriteOpts);
  }
  ctx.restore();

  // Clean Space-for-the-Unbound minimal pixel reaction bubble above head (NO raw system emojis!)
  if (emote) {
    const bob = Math.sin(t * 6) * 2.5;
    const bx = x;
    const by = y - 76 * scale + bob;
    ctx.save();
    ctx.fillStyle = '#fbf4e2';
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx - 13, by - 13, 26, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = emote === '!' ? '#c83e3e' : emote === '?' ? '#0284c7' : '#3b2416';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(emote, bx, by + 1);
    ctx.restore();
  }
}

// ============================================================
// 6. SLEEK ANIME EPISODE SUBTITLE BAR (Clean Cinema Typography!)
// ============================================================
export function drawCinemaSubtitle(ctx, W, H, speaker, line, accent = '#ffd166', barH = 14) {
  ctx.save();
  const h = 50;
  const y = H - barH - h;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(6, 9, 13, 0)');
  g.addColorStop(0.28, 'rgba(6, 9, 13, 0.82)');
  g.addColorStop(1, 'rgba(6, 9, 13, 0.96)');
  ctx.fillStyle = g;
  ctx.fillRect(0, y - 10, W, h + 10);

  // Thin crisp accent hairline
  ctx.fillStyle = accent;
  ctx.fillRect(22, y + 6, 3, h - 14);

  ctx.textAlign = 'left';
  ctx.font = '700 10.5px "JetBrains Mono", monospace';
  ctx.fillStyle = accent;
  ctx.fillText(speaker.toUpperCase(), 34, y + 17);

  ctx.font = '600 13.5px "Space Grotesk", sans-serif';
  ctx.fillStyle = '#f8f5ec';
  ctx.fillText(line, 34, y + 37);
  ctx.restore();
}

// Crisp Cinema Whip-Pan Flash Transition (0..1 over ~0.16s at shot cut!)
export function drawCinemaCutFlash(ctx, W, H, p, color = '#ffffff') {
  if (p <= 0 || p >= 1) return;
  ctx.save();
  ctx.globalAlpha = (1 - p) * 0.72;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

// Warm 2-Frame ASFTU Monochrome Impact Flash (Frame 0: Warm Cream #FFF5DC, Frame 1: Deep Espresso #24140E)
export function drawCleanImpactFlash(ctx, W, H, cx, cy, word, accent = '#F5B841', phase = 0.5) {
  ctx.save();
  const invertLight = phase < 0.42;
  ctx.fillStyle = invertLight ? '#FFF5DC' : '#24140E';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = invertLight ? '#24140E' : '#FFF5DC';
  const count = 28;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (invertLight ? 0.05 : 0);
    const r0 = 36 + (i % 3) * 18;
    const r1 = Math.hypot(W, H);
    const sp = 0.024 + (i % 2) * 0.018;
    ctx.beginPath();
    ctx.moveTo(Math.round(cx + Math.cos(a) * r0), Math.round(cy + Math.sin(a) * r0));
    ctx.lineTo(Math.round(cx + Math.cos(a - sp) * r1), Math.round(cy + Math.sin(a - sp) * r1));
    ctx.lineTo(Math.round(cx + Math.cos(a + sp) * r1), Math.round(cy + Math.sin(a + sp) * r1));
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(Math.round(cx), Math.round(cy), invertLight ? 58 : 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(Math.round(cx), Math.round(cy), invertLight ? 84 : 106, 0, Math.PI * 2);
  ctx.stroke();

  if (word) {
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.rotate(invertLight ? -0.09 : -0.05);
    const sc = invertLight ? 1.12 : 1.0;
    ctx.scale(sc, sc);
    ctx.font = '900 38px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = invertLight ? '#FFF5DC' : '#24140E';
    ctx.strokeText(word, 0, 13);
    ctx.fillStyle = invertLight ? '#24140E' : accent;
    ctx.fillText(word, 0, 13);
  }
  ctx.restore();
}

// ============================================================
// 7. 3-LAYER FOREGROUND PARALLAX (Custom FG Layer PNG OR Stylized Atmospheric Silhouettes!)
//    Foreground moves ~1.45x faster than camera pan for instant ASFTU cinema depth!
// ============================================================
export function drawForegroundParallax(ctx, W, H, sceneType, panX = 0, t = 0) {
  const fgShift = Math.round(-panX * 1.45);
  const customFg = getSceneLayers(sceneType)?.fg;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (customFg) {
    ctx.translate(Math.round(W / 2), Math.round(H / 2));
    drawCoverLayer(ctx, customFg, W, H, 1.08, panX * 1.45, 0);
    ctx.restore();
    return;
  }

  if (sceneType === 'kopitiam_rain' || sceneType === 'rain') {
    // Wooden window mullions + potted leaf corner silhouette + sliding glass rain streaks
    ctx.fillStyle = 'rgba(29, 29, 46, 0.52)';
    ctx.fillRect(fgShift - 18, 0, 34, H);
    ctx.fillRect(W - 18 + fgShift, 0, 38, H);
    ctx.fillRect(0, 0, W, 14);
    // Corner botanical silhouette swaying in storm breeze
    const sway = Math.round(Math.sin(t * 3.2) * 4);
    ctx.fillStyle = 'rgba(24, 34, 56, 0.56)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(26 + fgShift * 0.7 + i * 16 + sway, H - 16 - i * 14, 24, 8, -0.45 + i * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(140, 184, 222, 0.34)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const gx = Math.round((((i * 83 + fgShift * 0.6) % W) + W) % W);
      const gy = Math.round((((t * 150 + i * 67) % (H + 60)) + (H + 60)) % (H + 60) - 30);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 4, gy + 26);
      ctx.stroke();
    }
  } else if (sceneType === 'street_front') {
    // Signature Indonesian overhead utility cables (A Space for the Unbound touch!)
    ctx.strokeStyle = 'rgba(42, 26, 20, 0.52)';
    ctx.lineWidth = 2;
    const cableSag = Math.sin(t * 1.1) * 3;
    for (let i = 0; i < 2; i++) {
      const y0 = 28 + i * 18;
      ctx.beginPath();
      ctx.moveTo(-40 + fgShift * 0.4, y0);
      ctx.quadraticCurveTo(W * 0.5 + fgShift * 0.5, y0 + 26 + i * 10 + cableSag, W + 40 + fgShift * 0.4, y0 + 8);
      ctx.stroke();
    }
    // Left shophouse awning silhouette + right angsana tree branch & foliage silhouettes!
    ctx.fillStyle = 'rgba(42, 26, 20, 0.48)';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(138 + fgShift * 0.55, 0); ctx.lineTo(86 + fgShift * 0.55, 58); ctx.lineTo(0, 68);
    ctx.closePath();
    ctx.fill();

    const leafSway = Math.round(Math.sin(t * 1.8) * 3);
    ctx.fillStyle = 'rgba(42, 26, 20, 0.46)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(W - 24 - i * 24 + fgShift * 0.75 + leafSway, 18 + (i % 3) * 16, 28, 10, 0.35 - i * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft foreground streetlamp bokeh orbs
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 5; i++) {
      const bx = Math.round((((i * 215 + 60 + fgShift * 0.8 + Math.sin(t * 0.45 + i) * 16) % (W + 80)) + (W + 80)) % (W + 80) - 40);
      const by = Math.round(64 + (i % 3) * 135 + Math.cos(t * 0.65 + i * 2) * 10);
      const br = 20 + (i % 3) * 10;
      const bg = ctx.createRadialGradient(bx, by, 2, bx, by, br);
      const col = i % 2 === 0 ? 'rgba(255, 202, 92, 0.15)' : 'rgba(217, 78, 138, 0.1)';
      bg.addColorStop(0, col);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sceneType === 'bank_office') {
    // Formal dark mahogany courtroom pillars & lower wooden gallery rail silhouettes!
    ctx.fillStyle = 'rgba(29, 29, 46, 0.56)';
    ctx.fillRect(fgShift - 20, 0, 34, H);
    ctx.fillRect(W - 14 + fgShift, 0, 34, H);
    // Warm mahogany inner trim highlight on pillars
    ctx.fillStyle = 'rgba(110, 63, 43, 0.34)';
    ctx.fillRect(fgShift + 12, 0, 4, H);
    ctx.fillRect(W - 18 + fgShift, 0, 4, H);
    // Foreground courtroom desk edge silhouette at bottom corners
    ctx.fillStyle = 'rgba(42, 26, 20, 0.45)';
    ctx.fillRect(0, H - 16, Math.round(W * 0.24), 16);
    ctx.fillRect(Math.round(W * 0.76), H - 16, Math.round(W * 0.24), 16);
  } else {
    // Kopitiam dawn / night: carved Peranakan timber frame + swaying hanging lantern + potted fern leaves!
    ctx.fillStyle = 'rgba(42, 26, 20, 0.48)';
    ctx.fillRect(fgShift - 20, 0, 30, H);
    ctx.fillRect(W - 12 + fgShift, 0, 32, H);
    const sway = Math.round(Math.sin(t * 1.4) * 4);
    ctx.strokeStyle = 'rgba(42, 26, 20, 0.58)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64 + fgShift * 0.7, 0);
    ctx.lineTo(64 + fgShift * 0.7 + sway, 42);
    ctx.stroke();
    ctx.fillStyle = 'rgba(71, 43, 31, 0.55)';
    ctx.beginPath();
    ctx.ellipse(64 + fgShift * 0.7 + sway, 58, 17, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    // Potted plant leaf silhouette near lower-right corner
    ctx.fillStyle = 'rgba(42, 26, 20, 0.44)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(W - 28 + fgShift * 0.7 - i * 16, H - 14 - i * 14, 22, 7, 0.42 - i * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ============================================================
// 7B. FULL-SCREEN KEY CG ILLUSTRATION FRAME (+ ARTISTIC COMPOSED FALLBACK!)
// ============================================================
const KEY_CG_FALLBACK_PRESETS = {
  cg_day1_opening: {
    bg: 'bg_dawn',
    sceneId: 'kopitiam_dawn',
    mood: 'dawn',
    caption: 'KEDAI KOPI HOK SENG — SEJAK 1998',
    actors: [
      { id: 'pakhok', x: 0.36, h: 0.76, emotion: 'sad', active: true },
      { id: 'awen', x: 0.64, h: 0.78, emotion: 'neutral', active: true }
    ]
  },
  cg_day3_ormas: {
    bg: 'bg_street',
    sceneId: 'kopitiam_rain',
    mood: 'rain',
    caption: 'HUJAN BADAI DI JALAN PECINAN RAYA',
    actors: [
      { id: 'awen', x: 0.34, h: 0.78, emotion: 'angry', active: true },
      { id: 'ormas', x: 0.67, h: 0.8, emotion: 'smug', active: true }
    ]
  },
  cg_day7_bank: {
    bg: 'bg_bank',
    sceneId: 'bank_office',
    mood: 'court',
    caption: 'SIDANG EVALUASI KREDIT — BANK NUSANTARA',
    actors: [
      { id: 'pakhok', x: 0.2, h: 0.7, emotion: 'sad', active: false },
      { id: 'awen', x: 0.38, h: 0.76, emotion: 'neutral', active: true },
      { id: 'ratna', x: 0.66, h: 0.76, emotion: 'neutral', active: true },
      { id: 'bryan', x: 0.84, h: 0.72, emotion: 'smug', active: false }
    ]
  },
  cg_ending_good: {
    bg: 'bg_dawn',
    sceneId: 'kopitiam_dawn',
    mood: 'sunset',
    caption: 'WARISAN KEDAI HOK SENG — TERJAGA',
    actors: [
      { id: 'kaksiti', x: 0.2, h: 0.7, emotion: 'happy', active: true },
      { id: 'pakhok', x: 0.4, h: 0.76, emotion: 'happy', active: true },
      { id: 'awen', x: 0.6, h: 0.78, emotion: 'happy', active: true },
      { id: 'ratna', x: 0.8, h: 0.72, emotion: 'happy', active: true }
    ]
  },
  cg_ending_bad: {
    bg: 'bg_street',
    sceneId: 'kopitiam_rain',
    mood: 'rain',
    caption: 'SENJA TERAKHIR DI PECINAN',
    actors: [
      { id: 'awen', x: 0.36, h: 0.76, emotion: 'sad', active: true },
      { id: 'bryan', x: 0.68, h: 0.74, emotion: 'smug', active: false }
    ]
  }
};

export function drawKeyCgFrame(ctx, W, H, cgId, opts = {}) {
  const {
    progress = 0, // 0..1 slow ken-burns drift
    zoomStart = 1.0,
    zoomEnd = 1.06,
    panX = 0,
    panY = 0,
    mood = null,
    t = 0
  } = opts;

  const cgImg = getKeyCgImage(cgId);
  const z = zoomStart + (zoomEnd - zoomStart) * Math.min(1, Math.max(0, progress));
  const driftX = Math.round(panX + Math.sin(t * 0.35) * 6);
  const driftY = Math.round(panY + Math.cos(t * 0.28) * 3);
  const preset = KEY_CG_FALLBACK_PRESETS[cgId] || KEY_CG_FALLBACK_PRESETS.cg_day1_opening;
  const effMood = mood || preset.mood || 'dawn';

  if (cgImg) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(W / 2), Math.round(H / 2));
    drawCoverLayer(ctx, cgImg, W, H, z, driftX, driftY);
    ctx.restore();
    // Living atmosphere particles floating gently over full-screen Key CG!
    if (effMood === 'rain') {
      drawCinemaRain(ctx, W, H, t, 56);
    } else {
      const pal = MOOD_PALETTES[effMood] || MOOD_PALETTES.dawn;
      drawCinemaDustMotes(ctx, W, H, t, lerpRgba(pal.dustColor, pal.dustColor, 1), 18);
    }
    return true;
  }

  // Artistic Composed Fallback when custom Key CG illustration is not yet dropped into assets/art/cg/
  drawCinemaBackdrop(ctx, W, H, preset.bg, {
    sceneId: preset.sceneId,
    zoom: z + 0.04,
    panX: driftX,
    panY: driftY,
    mood: effMood,
    t
  });
  drawAnimeAtmosphereOverlay(ctx, W, H, effMood === 'court' ? 'spotlight' : 'hero_rise', W * 0.5, t);
  for (const a of preset.actors || []) {
    drawAnimatedStudioCutout(ctx, a.id, Math.round(W * a.x), Math.round(H + 14), {
      height: Math.round(H * a.h),
      active: a.active,
      emotion: a.emotion,
      t
    });
  }
  drawForegroundParallax(ctx, W, H, preset.sceneId, driftX, t);

  // Subtle film-still caption pill at top-left so player feels the Key CG storytelling beat
  if (preset.caption) {
    ctx.save();
    ctx.font = '700 10px "JetBrains Mono", monospace';
    const tw = ctx.measureText(preset.caption).width + 20;
    ctx.fillStyle = 'rgba(20, 13, 10, 0.72)';
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(20, 26, Math.round(tw), 22);
    ctx.strokeRect(20, 26, Math.round(tw), 22);
    ctx.fillStyle = '#F4E7CB';
    ctx.textAlign = 'left';
    ctx.fillText(preset.caption, 30, 41);
    ctx.restore();
  }
  return false;
}

// ============================================================
// 7C. CINEMATIC SCENE TRANSITIONS (Cross-Dissolve / Dip-to-Black / Slash Wipe)
// ============================================================
export function drawCinemaTransition(ctx, W, H, type, progress, snapshotCanvas = null, accent = '#F5B841') {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0 || p >= 1) return;
  if (type === 'slash_wipe') {
    drawAnimeSlashWipe(ctx, W, H, p, accent);
    return;
  }
  ctx.save();
  if (type === 'cross_dissolve' && snapshotCanvas) {
    ctx.globalAlpha = 1 - easeInOutQuad(p);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(snapshotCanvas, 0, 0, W, H);
  } else if (type === 'dip_to_black') {
    let alpha;
    if (p < 0.44) alpha = easeInOutQuad(p / 0.44);
    else if (p < 0.56) alpha = 1;
    else alpha = 1 - easeInOutQuad((p - 0.56) / 0.44);
    ctx.fillStyle = `rgba(20, 13, 10, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

// ============================================================
// 8. DRAMATIC CHIAROSCURO ANIME SPOTLIGHT & COLOR WASH OVERLAYS!
//    (Persona 5 interrogation lighting, Shonen tension, Makoto Shinkai golden rim!)
// ============================================================
export function drawAnimeAtmosphereOverlay(ctx, W, H, shotType, focusX, t, accent = '#ffd166') {
  ctx.save();
  if (shotType === 'spotlight') {
    // Darken surroundings cleanly while pouring a dramatic volumetric spotlight cone on the focal actor!
    ctx.fillStyle = 'rgba(4, 7, 14, 0.54)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'screen';
    const sg = ctx.createLinearGradient(focusX, 0, focusX, H);
    sg.addColorStop(0, 'rgba(255, 232, 165, 0.34)');
    sg.addColorStop(0.75, 'rgba(255, 210, 120, 0.12)');
    sg.addColorStop(1, 'rgba(255, 200, 100, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(focusX - 65, 0);
    ctx.lineTo(focusX + 65, 0);
    ctx.lineTo(focusX + 215, H);
    ctx.lineTo(focusX - 215, H);
    ctx.closePath();
    ctx.fill();
  } else if (shotType === 'dutch_villain') {
    // High-contrast Persona 5 / Shonen crimson-violet tension gradient from edges!
    const vg = ctx.createRadialGradient(focusX, H * 0.45, H * 0.16, W / 2, H / 2, W * 0.72);
    vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vg.addColorStop(0.65, 'rgba(88, 12, 48, 0.34)');
    vg.addColorStop(1, 'rgba(18, 4, 16, 0.72)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    // Subtle dark manga tension lines pulsing around perimeter
    ctx.strokeStyle = 'rgba(255, 73, 158, 0.22)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + Math.sin(t * 14 + i) * 0.02;
      const r0 = Math.min(W, H) * (0.48 + (i % 3) * 0.06);
      const r1 = Math.hypot(W, H) * 0.65;
      ctx.beginPath();
      ctx.moveTo(focusX + Math.cos(a) * r0, H * 0.46 + Math.sin(a) * r0);
      ctx.lineTo(focusX + Math.cos(a) * r1, H * 0.46 + Math.sin(a) * r1);
      ctx.stroke();
    }
  } else if (shotType === 'hero_rise') {
    // Blazing golden shonen determination backlight + rising embers!
    ctx.globalCompositeOperation = 'screen';
    const hg = ctx.createRadialGradient(focusX, H * 0.52, 20, focusX, H * 0.52, W * 0.52);
    hg.addColorStop(0, 'rgba(255, 224, 125, 0.32)');
    hg.addColorStop(0.55, 'rgba(69, 209, 158, 0.12)');
    hg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, W, H);
    // Rising golden determination embers
    for (let i = 0; i < 16; i++) {
      const p = (((t * 0.85 + i * 0.13) % 1) + 1) % 1;
      const ex = focusX + Math.sin(i * 2.4 + t * 2.5) * 240;
      const ey = H - p * (H + 20);
      const er = Math.max(1.2, (1 - p) * 4.5);
      ctx.fillStyle = i % 2 === 0 ? `rgba(255, 232, 130, ${(1 - p) * 0.85})` : `rgba(110, 231, 183, ${(1 - p) * 0.75})`;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (shotType === 'closeup_left' || shotType === 'closeup_right') {
    // Crisp soft background bokeh dimming opposite the close-up speaker so they pop off the screen!
    const sideG = ctx.createLinearGradient(shotType === 'closeup_left' ? W : 0, 0, shotType === 'closeup_left' ? 0 : W, 0);
    sideG.addColorStop(0, 'rgba(6, 10, 16, 0.55)');
    sideG.addColorStop(0.58, 'rgba(6, 10, 16, 0.12)');
    sideG.addColorStop(1, 'rgba(6, 10, 16, 0)');
    ctx.fillStyle = sideG;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

// ============================================================
// 9. RAZOR DIAGONAL ANIME SLASH WIPE (Persona 5 / Demon Slayer Scene Switch!)
// ============================================================
export function drawAnimeSlashWipe(ctx, W, H, progress, accent = '#ffd166') {
  if (progress <= 0 || progress >= 1) return;
  ctx.save();
  const sweep = easeOutExpo(progress);
  // Sweeping dark ink diagonal curtain peeling away left-to-right!
  const leadX = -160 + sweep * (W + 380);
  const trailW = (1 - progress) * W * 0.85;
  ctx.fillStyle = '#070a0f';
  ctx.beginPath();
  ctx.moveTo(leadX, 0);
  ctx.lineTo(leadX + trailW, 0);
  ctx.lineTo(leadX + trailW - 140, H);
  ctx.lineTo(leadX - 140, H);
  ctx.closePath();
  ctx.fill();

  // Glowing razor edge along the slash leading line!
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6 * (1 - progress * 0.5);
  ctx.shadowColor = accent;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(leadX, 0);
  ctx.lineTo(leadX - 140, H);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(leadX - 3, 0);
  ctx.lineTo(leadX - 143, H);
  ctx.stroke();
  ctx.restore();
}

// ============================================================
// 10. BOLD CEL-SHADED ANIME ONOMATOPOEIA CALLOUT ("DOOON!!", "PRIIIT!!", "BRAK!!")
// ============================================================
export function drawMangaActionCallout(ctx, x, y, text, color = '#ffe066', rot = -0.14, progress = 0.5) {
  if (!text || progress <= 0 || progress >= 1) return;
  const pop = progress < 0.18
    ? 0.4 + easeOutExpo(progress / 0.18) * 0.78
    : progress < 0.34
      ? 1.18 - ((progress - 0.18) / 0.16) * 0.18
      : 1.0;
  const alpha = progress > 0.75 ? Math.max(0, 1 - (progress - 0.75) / 0.25) : 1;
  const jx = progress < 0.3 ? Math.sin(progress * 110) * 4 : 0;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + jx, y);
  ctx.rotate(rot);
  ctx.scale(pop, pop);
  ctx.font = '900 32px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  // Thick offset ink shadow + crisp outline + vibrant fill
  ctx.fillStyle = '#090b10';
  ctx.fillText(text, 4, 5);
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#090b10';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

// ============================================================
// 11. SHONEN VICTORY & DRAMATIC DEFEAT DIRECTING PRIMITIVES
//     (Hit-Freeze Impact Frame, Symbolic Corner Cracks, Desaturation Wash, Celebration Particles)
// ============================================================
export function drawImpactFreezeFrame(ctx, W, H, progress, word = 'SKAKMAT!!', accent = '#FAD4A6') {
  const p = Math.max(0, Math.min(1, progress));
  ctx.save();
  // High-contrast alternating black-espresso / warm-cream flash (Gojo / Levi / Solo Leveling snap!)
  const invert = p < 0.38;
  ctx.fillStyle = invert ? '#1A110E' : '#FFF5DC';
  ctx.fillRect(0, 0, W, H);

  // Sharp radial impact speedlines converging to center
  const cx = Math.round(W * 0.5);
  const cy = Math.round(H * 0.48);
  const maxR = Math.hypot(W, H) * 0.72;
  ctx.fillStyle = invert ? '#FFF5DC' : '#24140E';
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + (invert ? 0 : 0.04);
    const spread = 0.012 + (i % 3) * 0.008;
    const inner = Math.min(W, H) * (0.14 + (i % 4) * 0.05);
    ctx.beginPath();
    ctx.moveTo(Math.round(cx + Math.cos(a) * inner), Math.round(cy + Math.sin(a) * inner));
    ctx.lineTo(Math.round(cx + Math.cos(a - spread) * maxR), Math.round(cy + Math.sin(a - spread) * maxR));
    ctx.lineTo(Math.round(cx + Math.cos(a + spread) * maxR), Math.round(cy + Math.sin(a + spread) * maxR));
    ctx.closePath();
    ctx.fill();
  }

  // Razor diagonal accent slash bar
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, Math.round(H * 0.42));
  ctx.lineTo(W, Math.round(H * 0.28));
  ctx.lineTo(W, Math.round(H * 0.34));
  ctx.lineTo(0, Math.round(H * 0.48));
  ctx.closePath();
  ctx.fill();

  if (word) {
    ctx.translate(cx, cy);
    ctx.rotate(-0.08);
    ctx.font = 'bold 34px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = invert ? accent : '#24140E';
    ctx.strokeText(word, 0, 12);
    ctx.fillStyle = invert ? '#FFF5DC' : accent;
    ctx.fillText(word, 0, 12);
  }
  ctx.restore();
}

export function drawSymbolicCornerCracks(ctx, W, H, progress = 1) {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.02) return;
  ctx.save();
  const drawBranch = (pts) => {
    const segs = Math.max(1, Math.floor((pts.length - 1) * p));
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass === 0 ? 'rgba(18, 22, 34, 0.85)' : 'rgba(220, 236, 255, 0.65)';
      ctx.lineWidth = pass === 0 ? 4.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= segs; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.stroke();
    }
  };
  // Top-left fracture cluster
  drawBranch([[0, 0], [34, 26], [62, 22], [96, 56], [130, 52]]);
  drawBranch([[34, 26], [28, 66], [56, 98]]);
  drawBranch([[62, 22], [86, 8], [122, 18]]);
  // Bottom-right fracture cluster
  drawBranch([[W, H], [W - 38, H - 28], [W - 74, H - 24], [W - 112, H - 62], [W - 146, H - 56]]);
  drawBranch([[W - 38, H - 28], [W - 26, H - 72], [W - 58, H - 104]]);
  drawBranch([[W - 74, H - 24], [W - 96, H - 8], [W - 134, H - 16]]);
  ctx.restore();
}

export function drawDefeatDesaturationWash(ctx, W, H, intensity = 0.85, t = 0) {
  const k = Math.max(0, Math.min(1, intensity));
  ctx.save();
  // Soft cool slate-blue desaturated grade (never harsh black!)
  const wg = ctx.createLinearGradient(0, 0, 0, H);
  wg.addColorStop(0, `rgba(26, 36, 56, ${(0.52 * k).toFixed(3)})`);
  wg.addColorStop(0.55, `rgba(42, 54, 76, ${(0.34 * k).toFixed(3)})`);
  wg.addColorStop(1, `rgba(18, 24, 38, ${(0.58 * k).toFixed(3)})`);
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, W, H);

  // Subtle vertical anime gloom stripes hanging from the upper edge
  ctx.strokeStyle = `rgba(140, 184, 222, ${(0.24 * k).toFixed(3)})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 20; i++) {
    const gx = Math.round(((i + 0.5) / 20) * W);
    const len = Math.round(36 + ((i * 29) % 44) + Math.sin(t * 2 + i) * 6);
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, len);
    ctx.stroke();
  }

  // Pixel drizzle streaks falling gently diagonally
  ctx.fillStyle = `rgba(176, 212, 240, ${(0.42 * k).toFixed(3)})`;
  for (let i = 0; i < 36; i++) {
    const rx = Math.round((((i * 73 - t * 90) % (W + 40)) + (W + 40)) % (W + 40) - 20);
    const ry = Math.round((((i * 47 + t * 290) % (H + 30)) + (H + 30)) % (H + 30) - 15);
    ctx.fillRect(rx, ry, 2, 10);
  }
  ctx.restore();
}

export function drawCelebrationParticles(ctx, W, H, kind = 'coffee_gold', t = 0) {
  ctx.save();
  if (kind === 'coffee_gold') {
    // Golden coffee droplets + sparkling pixel stars drifting warmly upward
    for (let i = 0; i < 24; i++) {
      const p = (((t * (0.45 + (i % 4) * 0.08) + i * 0.13) % 1) + 1) % 1;
      const x = Math.round(((i * 97 + Math.sin(t * 2.2 + i) * 28) % W + W) % W);
      const y = Math.round(H - p * (H + 30));
      const sz = i % 3 === 0 ? 5 : 3;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.85;
      ctx.fillStyle = i % 3 === 0 ? '#FFF5DC' : i % 2 === 0 ? '#F5B841' : '#C87A3B';
      ctx.fillRect(x, y, sz, sz);
      if (i % 4 === 0) {
        ctx.fillStyle = '#FFF9EB';
        ctx.fillRect(x - 2, y + 1, sz + 4, 1);
        ctx.fillRect(x + 1, y - 2, 1, sz + 4);
      }
    }
  } else if (kind === 'receipt_notes') {
    // Fluttering crisp ledger receipts & victory confetti sheets
    for (let i = 0; i < 18; i++) {
      const p = (((t * (0.35 + (i % 3) * 0.09) + i * 0.19) % 1) + 1) % 1;
      const x = Math.round(((i * 113 + Math.sin(t * 3 + i * 1.4) * 42) % W + W) % W);
      const y = Math.round(-16 + p * (H + 32));
      ctx.save();
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
      ctx.translate(x, y);
      ctx.rotate(Math.sin(t * 4 + i) * 0.45);
      ctx.fillStyle = '#2A1A14';
      ctx.fillRect(-6, -4, 12, 9);
      ctx.fillStyle = i % 3 === 0 ? '#FFD166' : '#F4E7CB';
      ctx.fillRect(-5, -3, 10, 7);
      ctx.fillStyle = '#52B788';
      ctx.fillRect(-3, -1, 6, 2);
      ctx.restore();
    }
  } else if (kind === 'comedy_petals') {
    // Festive blossoms & bright golden anime sparkles
    const cols = ['#FFD166', '#FFF1C9', '#F4A2B8', '#8BF5CB'];
    for (let i = 0; i < 22; i++) {
      const p = (((t * (0.38 + (i % 4) * 0.07) + i * 0.17) % 1) + 1) % 1;
      const x = Math.round(((i * 89 + Math.cos(t * 2.4 + i) * 34) % W + W) % W);
      const y = Math.round(-12 + p * (H + 24));
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.88;
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(x, y, 5, 4);
      ctx.fillStyle = '#2A1A14';
      ctx.fillRect(x, y + 4, 5, 1);
    }
  }
  ctx.restore();
}
