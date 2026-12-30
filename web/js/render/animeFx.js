// KOHPITIAM — Poetic Anime & Pixel-Crisp Storytelling FX (A Space for the Unbound × Classic Visual Novel)

export function drawAnimeSpeedLines(ctx, W, H, cx, cy, t, color = 'rgba(255, 241, 201, 0.3)', count = 34, innerRatio = 0.36) {
  ctx.save();
  const maxR = Math.hypot(W, H) * 0.72;
  const innerR = Math.min(W, H) * innerRatio;
  ctx.fillStyle = color;

  for (let i = 0; i < count; i++) {
    const seed = i * 1.6180339;
    const ang = (i / count) * Math.PI * 2 + Math.sin(t * 18 + seed) * 0.03;
    const jitter = ((Math.sin(t * 28 + i * 7.3) + 1) * 0.5) * 54;
    const r0 = innerR + jitter;
    const spread = 0.01 + (i % 3) * 0.006;

    ctx.beginPath();
    ctx.moveTo(Math.round(cx + Math.cos(ang) * r0), Math.round(cy + Math.sin(ang) * r0));
    ctx.lineTo(Math.round(cx + Math.cos(ang - spread) * maxR), Math.round(cy + Math.sin(ang - spread) * maxR));
    ctx.lineTo(Math.round(cx + Math.cos(ang + spread) * maxR), Math.round(cy + Math.sin(ang + spread) * maxR));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawAnimeHorizontalLines(ctx, W, H, t, color = 'rgba(255, 255, 255, 0.35)', count = 24) {
  ctx.save();
  ctx.strokeStyle = color;
  for (let i = 0; i < count; i++) {
    const y = ((i * (H / count) + Math.sin(t * 18 + i) * 6) % H + H) % H;
    const len = 120 + (i % 4) * 90;
    const x = (((W - ((t * 1650 + i * 193) % (W + len))) % (W + len)) + (W + len)) % (W + len) - len;
    ctx.lineWidth = 1.5 + (i % 3) * 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  ctx.restore();
}

// Persona 5 / Ace Attorney / Shokugeki Diagonal Anime Cut-In Slash!
// progress: 0 -> 1 over the cut-in duration (~0.9s)
export function drawAnimeCutIn(ctx, W, H, progress, opts = {}) {
  const {
    portraitImg = null,
    title = 'SKAKMAT DATA!!',
    subtitle = 'AWEN • BUSINESS ANALYST',
    accent = '#ffd166',
    bgStart = '#14532d',
    bgEnd = '#052e16',
    flash = true
  } = opts;

  if (progress <= 0 || progress >= 1) return;

  // Snappy anime ease-in-hold-out curve!
  let slide;
  if (progress < 0.16) slide = progress / 0.16;
  else if (progress > 0.82) slide = (1 - progress) / 0.18;
  else slide = 1;

  const bandH = Math.round(H * 0.34);
  const centerY = H * 0.48;

  ctx.save();

  // Brief white anime impact flash right at cut-in onset!
  if (flash && progress < 0.11) {
    ctx.fillStyle = `rgba(255, 255, 255, ${(1 - progress / 0.11) * 0.65})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Darken backdrop slightly for dramatic focus
  ctx.fillStyle = `rgba(5, 8, 12, ${slide * 0.42})`;
  ctx.fillRect(0, 0, W, H);

  // Diagonal Persona-style tilted band!
  ctx.translate(W / 2, centerY);
  ctx.rotate(-0.085);
  ctx.scale(1, Math.max(0.05, slide));

  const bw = W * 1.25;
  const bh = bandH;

  // Outer electric border glow
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 24;
  const grd = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
  grd.addColorStop(0, bgStart);
  grd.addColorStop(0.5, bgEnd);
  grd.addColorStop(1, bgStart);
  ctx.fillStyle = grd;
  ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
  ctx.restore();

  // Crisp gold/white slash borders
  ctx.fillStyle = accent;
  ctx.fillRect(-bw / 2, -bh / 2 - 5, bw, 6);
  ctx.fillRect(-bw / 2, bh / 2 - 1, bw, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-bw / 2, -bh / 2 + 2, bw, 2);
  ctx.fillRect(-bw / 2, bh / 2 - 4, bw, 2);

  // High-speed manga streaks inside the cut-in band!
  ctx.save();
  ctx.beginPath();
  ctx.rect(-bw / 2, -bh / 2, bw, bh);
  ctx.clip();
  for (let i = 0; i < 18; i++) {
    const ly = -bh / 2 + (i / 18) * bh;
    const lx = -bw / 2 + (((progress * 2600 + i * 170) % (bw + 240)) - 240);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : `${accent}44`;
    ctx.fillRect(lx, ly, 150 + (i % 3) * 60, 2.5 + (i % 2) * 2);
  }

  // Dramatic zoomed 32-bit character portrait sliding in from left!
  const portSize = bh * 1.15;
  const portX = -W * 0.32 + (1 - slide) * -140 + progress * 24;
  if (portraitImg) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(portX - portSize * 0.45, -bh / 2);
    ctx.lineTo(portX + portSize * 0.58, -bh / 2);
    ctx.lineTo(portX + portSize * 0.42, bh / 2);
    ctx.lineTo(portX - portSize * 0.58, bh / 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(portraitImg, portX - portSize / 2, -portSize / 2 + 6, portSize, portSize);
    ctx.restore();
    // Slanted portrait frame shine
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(portX + portSize * 0.58, -bh / 2);
    ctx.lineTo(portX + portSize * 0.42, bh / 2);
    ctx.stroke();

    // Blinding Anime Glasses/Eye Glint Star (`✦`)!
    const glintP = Math.sin(progress * Math.PI);
    drawAnimeSparkleStar(ctx, portX + 12, -16, 22 * glintP, '#ffffff', accent);
  }

  // Explosive Anime Typography!
  const textX = W * 0.09 + (1 - slide) * 160;
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px "JetBrains Mono", monospace';
  ctx.fillStyle = accent;
  ctx.fillText(subtitle, textX, -22);

  ctx.font = 'bold 28px "Press Start 2P", monospace';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#120a05';
  ctx.strokeText(title, textX, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, textX, 18);

  ctx.restore();
  ctx.restore();
}

export function drawAnimeSparkleStar(ctx, x, y, size, coreCol = '#FFF1C9', glowCol = '#F5B841') {
  if (size <= 0.8) return;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.strokeStyle = '#2A1A14';
  ctx.lineWidth = 1.4;
  ctx.fillStyle = coreCol;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? size : size * 0.25;
    const a = (i * Math.PI) / 4;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = glowCol;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

// Restrained Atmospheric Emotion Aura around Portraits (ASFTU style — warm outlines, zero JoJo katakana!)
export function drawAnimePortraitAura(ctx, cx, cy, size, emotion, t) {
  ctx.save();
  if (emotion === 'angry' || emotion === 'shock') {
    for (let i = 0; i < 6; i++) {
      const p = (((t * 1.8 + i * 0.17) % 1) + 1) % 1;
      const fx = Math.round(cx - 8 + (i / 5) * (size + 16) + Math.sin(t * 10 + i) * 4);
      const fy = Math.round(cy + size - p * (size + 32));
      const rad = Math.max(2, Math.round((1 - p) * 11));
      ctx.fillStyle = i % 2 === 0
        ? `rgba(201, 59, 59, ${((1 - p) * 0.45).toFixed(3)})`
        : `rgba(242, 166, 90, ${((1 - p) * 0.4).toFixed(3)})`;
      ctx.fillRect(fx - rad / 2, fy - rad / 2, rad, rad);
    }
  } else if (emotion === 'smug') {
    const pulse = 0.18 + Math.abs(Math.sin(t * 3.2)) * 0.1;
    const rad = ctx.createRadialGradient(cx + size / 2, cy + size / 2, size * 0.2, cx + size / 2, cy + size / 2, size * 0.78);
    rad.addColorStop(0, `rgba(74, 66, 110, ${pulse.toFixed(3)})`);
    rad.addColorStop(1, 'rgba(74, 66, 110, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(cx - 32, cy - 32, size + 64, size + 64);
  } else if (emotion === 'worried' || emotion === 'sad') {
    ctx.strokeStyle = 'rgba(140, 184, 222, 0.48)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const lx = Math.round(cx + 12 + i * ((size - 24) / 5));
      const drop = Math.round((((t * 52 + i * 19) % 26) + 26) % 26);
      ctx.beginPath();
      ctx.moveTo(lx, cy - 12 + Math.round(drop * 0.3));
      ctx.lineTo(lx, cy + 36 + drop);
      ctx.stroke();
    }
  } else if (emotion === 'happy' || emotion === 'determined') {
    for (let i = 0; i < 4; i++) {
      const p = (((t * 0.95 + i * 0.25) % 1) + 1) % 1;
      const sx = cx - 10 + i * (size * 0.34) + Math.sin(t * 3.5 + i) * 8;
      const sy = cy + size * 0.7 - p * (size + 20);
      const starSz = Math.sin(p * Math.PI) * 10;
      drawAnimeSparkleStar(ctx, sx, sy, starSz, '#FFF1C9', '#F5B841');
    }
  }
  ctx.restore();
}

export function drawTeamRocketTwinkle(ctx, x, y, t) {
  const pulse = Math.abs(Math.sin(t * 9));
  drawAnimeSparkleStar(ctx, x, y, 8 + pulse * 14, '#FFF1C9', '#F5B841');
  ctx.save();
  ctx.font = 'bold 11px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FAD4A6';
  ctx.strokeStyle = '#2A1A14';
  ctx.lineWidth = 3;
  ctx.strokeText('TING!!', Math.round(x), Math.round(y + 28));
  ctx.fillText('TING!!', Math.round(x), Math.round(y + 28));
  ctx.restore();
}

export function drawMangaSfxText(ctx, x, y, text, color = '#FAD4A6', stroke = '#C93B3B', fontSize = 18, rot = -0.1) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(rot);
  ctx.font = `bold ${fontSize}px "Press Start 2P", monospace`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 6;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, 0, 0);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#2A1A14';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
