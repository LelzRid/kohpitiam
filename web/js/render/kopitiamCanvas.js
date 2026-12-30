// KOHPITIAM — 32-Bit Studio Pixel Art Isometric Kopitiam Renderer (Unified Counter + Zero-Clipping Y-Depth Sorting)

import {
  drawDetailedCharacter,
  drawPixelUiIcon,
  getArtImage,
  getAtlas,
  mapEmojiToPixelIcon
} from './pixelArtAtlas.js';
import { drawCustomFullBodySprite } from './spriteSheetEngine.js';
import { drawAnimeCutIn, drawAnimeSparkleStar, drawAnimeSpeedLines } from './animeFx.js';
import {
  AWEN_POS,
  CANVAS_SIZE,
  CAT_POS,
  CORRIDOR_Y,
  FLOOR_GRID_COLS,
  FLOOR_GRID_ROWS,
  FOYER_Y,
  GRID_CELL_H,
  GRID_CELL_W,
  GRID_ORIGIN_X,
  GRID_ORIGIN_Y,
  PAKHOK_POS,
  UNIFIED_COUNTER_POS,
  canvasToGrid,
  getChairCanvasPos,
  getStaffSpot,
  getTableSlotCanvasPos,
  gridToCanvasCenter
} from '../config/layoutConfig.js';
import { getDayConfig, getFurnitureEffects, getTableCapacity } from '../engine/state.js';

export {
  CAT_POS,
  CORRIDOR_Y,
  FOYER_Y,
  GRID_CELL_H,
  GRID_CELL_W,
  GRID_ORIGIN_X,
  GRID_ORIGIN_Y,
  UNIFIED_COUNTER_POS,
  canvasToGrid,
  getChairCanvasPos,
  getTableSlotCanvasPos,
  gridToCanvasCenter
};

export function createWeatherParticles() {
  const rain = [];
  for (let i = 0; i < 115; i++) {
    rain.push({
      x: Math.random() * 960,
      y: Math.random() * 580,
      len: 12 + Math.random() * 14,
      spd: 440 + Math.random() * 180
    });
  }
  const motes = [];
  for (let i = 0; i < 24; i++) {
    motes.push({
      x: 80 + Math.random() * 800,
      y: 120 + Math.random() * 310,
      spd: 5 + Math.random() * 9,
      phase: Math.random() * Math.PI * 2
    });
  }
  return { rain, motes };
}

export function getShopLightingState(gameHour = 8.2, weather = 'normal') {
  const h = Math.max(6.5, Math.min(17.5, Number(gameHour) || 8.2));
  const dayT = (h - 6.5) / 10.5; // 0 at 06:30, 1 at 17:00
  const sunShiftX = Math.round(-26 + dayT * 56);
  const shadowOffsetX = Math.round(-3 + dayT * 6);
  const isRain = weather === 'rain';
  const isHot = weather === 'hot';

  // Morning golden shafts peak 06:30..10:30, then gently soften
  const morningRayAlpha = isRain
    ? 0
    : h < 11.2
      ? Math.max(0, Math.min(0.18, (1 - Math.max(0, h - 8.2) / 3.0) * 0.18))
      : 0;

  // Afternoon ASFTU golden-hour orange wash ramps smoothly 14:00..17:00
  const sunsetProgress = Math.max(0, Math.min(1, (h - 14.0) / 3.0));
  const sunsetAlpha = isRain ? 0 : sunsetProgress * 0.24;

  // Warm yellow hanging lanterns glow brighter in afternoon golden hour or cloudy/rainy weather!
  const lanternGlow = isRain
    ? 0.48
    : h >= 14.2
      ? 0.22 + sunsetProgress * 0.32
      : h <= 7.5
        ? 0.28
        : 0.14;

  return {
    gameHour: h,
    dayT,
    sunShiftX,
    shadowOffsetX,
    morningRayAlpha,
    sunsetProgress,
    sunsetAlpha,
    lanternGlow,
    isRain,
    isHot
  };
}

const CANVAS_FONT_SANS = '"Space Grotesk", "Segoe UI", system-ui, sans-serif';
const CANVAS_FONT_MONO = '"JetBrains Mono", "Cascadia Mono", Consolas, monospace';

export function renderKopitiamScene(ctx, state, sim, timeSec, weatherFx, editorOpts = null) {
  const W = CANVAS_SIZE.width;
  const H = CANVAS_SIZE.height;
  if (typeof window !== 'undefined' && ctx?.canvas && typeof ctx.setTransform === 'function') {
    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
    const targetW = Math.round(W * dpr);
    const targetH = Math.round(H * dpr);
    if (ctx.canvas.width !== targetW) ctx.canvas.width = targetW;
    if (ctx.canvas.height !== targetH) ctx.canvas.height = targetH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const dayCfg = getDayConfig(state.day, state);
  const weather = dayCfg.weather;
  const furnEff = getFurnitureEffects(state);
  const atlas = getAtlas();
  const bgImg = getArtImage('bg_interior');
  const gameHour = sim ? sim.gameMinutes / 60 : 8.2;
  const light = getShopLightingState(gameHour, weather);

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);

  // 1. Studio 32-Bit Peranakan Kopitiam Interior Backdrop
  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, W, H);
  } else {
    ctx.fillStyle = '#241712';
    ctx.fillRect(0, 0, W, H);
  }

  // 2. Heritage Wall Signboard + Warm Lantern Glow + Installed Wall/Kitchen/Pantry Equipment
  drawArchitecturalSignage(ctx, state, furnEff, timeSec, light);
  drawInstalledUpgrades(ctx, state, furnEff, atlas, timeSec);

  // 3. Live Pixel Coffee Steam from Brass Kopi Boiler & Kitchen Pots
  drawLiveKitchenSteam(ctx, timeSec, furnEff);

  // 4. Floorplan Grid Overlay (only in Phase 2 Interior Editor)
  if (editorOpts) {
    drawEditorGridOverlay(ctx, state, editorOpts);
  }

  // 6. Staff stationed BEHIND the Left/Right Counters & Animated Floor Staff State Machine (7+ staff supported!)
  const localEmps = (state.employees || []).filter((e) => !e.assignedBranch && !e.restingToday);
  const liveActors = sim && Array.isArray(sim.staffActors) ? sim.staffActors : null;
  const boostSprint = Boolean(sim && sim.baristaBoostLeft > 0);

  const staffRenderItems = liveActors
    ? liveActors.map((a) => ({
        emp: a.emp,
        idx: a.idx,
        zone: a.zone,
        x: a.x,
        y: a.y,
        tagY: a.y + a.tagOffsetY,
        state: a.state,
        walkPhase: a.walkPhase,
        carryingCup: a.carryingCup,
        orderIcon: a.orderIcon
      }))
    : localEmps.map((emp, idx) => {
        const sp = getStaffSpot(idx);
        return {
          emp,
          idx,
          zone: sp.zone,
          x: sp.x,
          y: sp.y,
          tagY: sp.tagY,
          state: 'idle',
          walkPhase: 0,
          carryingCup: false,
          orderIcon: ''
        };
      });

  const getActorTagInfo = (item) => {
    const base = formatStaffTag(item.emp.name);
    if (!sim || item.state === 'idle' || item.state === 'returning') return { text: base, iconId: null };
    if (item.state === 'delivering' || item.state === 'serving') {
      return { text: base, iconId: mapEmojiToPixelIcon(item.orderIcon) };
    }
    return { text: base, iconId: 'fire' };
  };

  // --- LEFT COUNTER STAFF (Awen + Slot 0) ---
  const awenBusy = Boolean(sim && sim.awenState && sim.awenState !== 'idle');
  const awenShiftX = sim && awenBusy ? Math.round(Math.sin(timeSec * (boostSprint ? 5.5 : 3.2)) * 5) : 0;
  const awenWalk = awenBusy ? timeSec * (boostSprint ? 6.5 : 4.2) : 0;
  if (!drawCustomFullBodySprite(ctx, 'awen', Math.round(AWEN_POS.x + awenShiftX), Math.round(AWEN_POS.y), { targetHeight: 62, walkPhase: awenWalk, sprint: boostSprint && awenBusy, t: timeSec })) {
    drawDetailedCharacter(ctx, Math.round(AWEN_POS.x + awenShiftX), Math.round(AWEN_POS.y), {
      shirt: '#2E7D63',
      hair: '#2A1A14',
      apron: true,
      apronColor: '#7A4A28',
      glasses: true,
      carryingCup: awenBusy,
      sprint: boostSprint && awenBusy,
      walkPhase: awenWalk,
      scale: 0.92
    });
  }

  staffRenderItems.forEach((item) => {
    if (item.zone !== 'left') return;
    const { emp } = item;
    if (!drawCustomFullBodySprite(ctx, emp.id, Math.round(item.x), Math.round(item.y), { targetHeight: 62, walkPhase: item.walkPhase, sprint: boostSprint && item.state !== 'idle', t: timeSec })) {
      drawDetailedCharacter(ctx, Math.round(item.x), Math.round(item.y), {
        shirt: emp.id === 'kaksiti' ? '#F4E7CB' : (emp.shirtColor || '#E6A938'),
        hair: emp.hairColor || '#2A1A14',
        apron: true,
        apronColor: emp.id === 'kaksiti' ? '#D9A441' : '#6B3F28',
        hijab: emp.id === 'kaksiti' ? '#2E7D63' : null,
        carryingCup: item.carryingCup,
        sprint: boostSprint && item.state !== 'idle',
        walkPhase: item.walkPhase,
        scale: 0.92
      });
    }
  });

  // RE-STAMP Left Marble Counter Front & Pastry Case IN FRONT of Left Counter Staff
  if (bgImg) {
    stampBgSlice(ctx, bgImg, W, H, 62, 200, 116, 59);
    stampBgSlice(ctx, bgImg, W, H, 178, 160, 136, 99);
  }

  // --- RIGHT COUNTER STAFF (Pak Hok + Slot 1) ---
  if (!drawCustomFullBodySprite(ctx, 'pakhok', Math.round(PAKHOK_POS.x), Math.round(PAKHOK_POS.y), { targetHeight: 62, t: timeSec })) {
    drawDetailedCharacter(ctx, Math.round(PAKHOK_POS.x), Math.round(PAKHOK_POS.y), {
      shirt: '#F4E7CB',
      hair: '#D8DEE3',
      apron: true,
      apronColor: '#8C5128',
      glasses: true,
      mustache: true,
      personaId: 'pakhok',
      walkPhase: 0,
      scale: 0.92
    });
  }

  staffRenderItems.forEach((item) => {
    if (item.zone !== 'right') return;
    const { emp } = item;
    if (!drawCustomFullBodySprite(ctx, emp.id, Math.round(item.x), Math.round(item.y), { targetHeight: 62, walkPhase: item.walkPhase, sprint: boostSprint && item.state !== 'idle', t: timeSec })) {
      drawDetailedCharacter(ctx, Math.round(item.x), Math.round(item.y), {
        shirt: emp.shirtColor || '#E6A938',
        hair: emp.hairColor || '#2A1A14',
        apron: true,
        apronColor: '#6B3F28',
        carryingCup: item.carryingCup,
        sprint: boostSprint && item.state !== 'idle',
        walkPhase: item.walkPhase,
        scale: 0.92
      });
    }
  });

  // RE-STAMP Right Wooden Cashier Counter, Glass Jars & Cash Register IN FRONT of Right Counter Staff!
  if (bgImg) {
    stampBgSlice(ctx, bgImg, W, H, 782, 198, 104, 62);
    stampBgSlice(ctx, bgImg, W, H, 886, 174, 58, 86);
  }

  // Draw crisp Counter Signage plaques & Counter Staff Name Tags cleanly staggered
  drawCounterPlaques(ctx);
  drawLabelTag(ctx, Math.round(AWEN_POS.x + awenShiftX), AWEN_POS.tagY, 'AWEN', '#7BE3B3', awenBusy ? mapEmojiToPixelIcon(sim.awenOrderIcon) : null);
  drawLabelTag(ctx, Math.round(PAKHOK_POS.x), PAKHOK_POS.tagY, 'PAK HOK', '#FFF1C9');
  staffRenderItems.forEach((item) => {
    if (item.zone === 'floor') return;
    const info = getActorTagInfo(item);
    drawLabelTag(ctx, Math.round(item.x), Math.round(item.tagY), info.text, '#FAD4A6', info.iconId);
  });

  // 7. UNIFIED Y-DEPTH SORTED RENDER LIST (Animated Floor Staff + Furniture + Customers + Mochi Cat — ZERO CLIPPING!)
  const renderList = [];
  const overlayBubbles = [];
  const maxActiveTables = getTableCapacity(state);
  let tableSlotCounter = 0;

  staffRenderItems.forEach((item) => {
    if (item.zone !== 'floor') return;
    const { emp } = item;
    const info = getActorTagInfo(item);
    renderList.push({
      sortY: item.y,
      draw: () => {
        if (!drawCustomFullBodySprite(ctx, emp.id, Math.round(item.x), Math.round(item.y), { targetHeight: 60, walkPhase: item.walkPhase, sprint: boostSprint && item.state !== 'idle', t: timeSec })) {
          drawDetailedCharacter(ctx, Math.round(item.x), Math.round(item.y), {
            shirt: emp.shirtColor || '#E6A938',
            hair: emp.hairColor || '#2A1A14',
            apron: true,
            apronColor: '#6B3F28',
            carryingCup: item.carryingCup,
            sprint: boostSprint && item.state !== 'idle',
            walkPhase: item.walkPhase,
            scale: 0.9
          });
        }
      }
    });
    overlayBubbles.push({
      x: item.x,
      y: item.tagY,
      w: 76,
      h: 16,
      draw: (bx, by) => drawLabelTag(ctx, Math.round(bx), Math.round(by), info.text, item.state === 'delivering' ? '#7BE3B3' : '#FAD4A6', info.iconId)
    });
  });

  // Cozy Stardew Kopitiam Cat "Mochi" properly Y-sorted inside renderList
  renderList.push({
    sortY: CAT_POS.y,
    draw: () => drawKopitiamCat(ctx, CAT_POS.x, CAT_POS.y, timeSec, sim?.mochiHearts || 0)
  });

  for (const placed of state.placedFurniture || []) {
    if (placed.col >= FLOOR_GRID_COLS || placed.row >= FLOOR_GRID_ROWS) continue;
    const { x, y } = gridToCanvasCenter(placed.col, placed.row);
    const id = placed.itemId;
    let slotA = -1;
    let slotB = -1;
    if (id === 'meja_marmer' || id === 'sofa_vintage' || id === 'meja_bar_jendela') slotA = tableSlotCounter++;
    else if (id === 'meja_komunal') {
      slotA = tableSlotCounter++;
      slotB = tableSlotCounter++;
    }
    const furnSortY = id === 'sofa_vintage' ? y + 3 : y + 7;
    renderList.push({
      sortY: furnSortY,
      draw: () => drawSingleFurniture(ctx, id, Math.round(x), Math.round(y), slotA, slotB, maxActiveTables, sim, timeSec, light, atlas)
    });
  }

  if (sim && sim.customers) {
    for (const c of sim.customers) {
      if (c.state === 'gone') continue;
      renderList.push({
        sortY: c.y,
        draw: () => drawCustomerBody(ctx, c, timeSec)
      });
      collectCustomerOverlays(ctx, c, timeSec, overlayBubbles);
    }
  } else if (!editorOpts) {
    renderList.push({
      sortY: CORRIDOR_Y,
      draw: () => drawDetailedCharacter(ctx, 206, CORRIDOR_Y, { shirt: '#26a84c', helmet: true, scale: 0.92 })
    });
    renderList.push({
      sortY: CORRIDOR_Y + 1,
      draw: () => drawDetailedCharacter(ctx, 266, CORRIDOR_Y + 1, { shirt: '#4ea8de', scale: 0.92 })
    });
    renderList.push({
      sortY: FOYER_Y,
      draw: () => drawDetailedCharacter(ctx, 516, FOYER_Y, { shirt: '#f4ece0', hair: '#e5e7eb', glasses: true, mustache: true, scale: 0.92 })
    });
  }

  renderList.sort((a, b) => a.sortY - b.sortY);
  for (const entry of renderList) {
    entry.draw();
  }

  // 7A. RE-STAMP FRONT WOODEN PARTITION, OPEN DOOR LEAVES & POTTED PLANTS IN FRONT OF INTERIOR ACTORS!
  // Keeps doorway gap (x: 442..518) open for entering/exiting customers, so NOTHING ever clips the wooden wall or plants!
  if (bgImg) {
    stampBgSlice(ctx, bgImg, W, H, 0, 413, 442, 128);       // Left wooden lattice wall + left plant + left open door leaf
    stampBgSlice(ctx, bgImg, W, H, 518, 413, W - 518, 128); // Right open door leaf + right plants + right lattice wall
    // Re-stamp doorway top lintel beam ONLY when no customer is mid-threshold below it
    stampBgSlice(ctx, bgImg, W, H, 438, 413, 84, 17);       // Wooden doorway header lintel (y: 413..430)
  }

  // Re-draw sidewalk events (Kopi Hok Otentik board, Promo Kampus, Jukir) cleanly ON TOP of front sidewalk!
  drawSidewalkEvents(ctx, W, state, timeSec);

  // 7B. DE-OVERLAPPED OVERLAY BUBBLE PASS (Order icons, patience bars, speech chatter & VIP tags NEVER collide!)
  drawDeoverlappedBubbles(ctx, overlayBubbles);

  // 8. Celebration Confetti, Combo Streak Pill, Rush Hour / Viral Banners & Floating Popups
  if (sim && sim.confetti) {
    for (const cf of sim.confetti) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, cf.life));
      ctx.fillStyle = cf.col;
      ctx.fillRect(cf.x, cf.y, 6, 4);
      ctx.restore();
    }
  }

  if (sim && !editorOpts) {
    drawLiveOpsBanners(ctx, W, sim, timeSec);
  }

  if (sim && sim.popups) {
    for (const p of sim.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#120d0a';
      ctx.fillText(p.text, p.x + 1.5, p.y + 1.5);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  }

  // 9. Warm Lantern Halos, Time-of-Day Sunlight/Sunset, Anime Fever Speed-Lines & Shokugeki Cut-In!
  if (!editorOpts) {
    drawAtmosphereAndWeather(ctx, W, H, weather, gameHour, timeSec, weatherFx, light);
    if (sim) {
      // Subtle hype anime speed-lines at screen edges during Rush Hour, Viral Fever, or Combo >= 5!
      if (sim.viralBoostMinutes > 0 || sim.comboStreak >= 5 || (sim.isRushHour && sim.isRushHour())) {
        const slCol = sim.viralBoostMinutes > 0 ? 'rgba(255, 215, 90, 0.24)' : 'rgba(255, 255, 255, 0.16)';
        drawAnimeSpeedLines(ctx, W, H, W / 2, H / 2, timeSec, slCol, 32, 0.44);
      }
      // Persona 5 / Shokugeki Diagonal Anime Cut-In Slash!
      if (sim.activeCutIn) {
        const ci = sim.activeCutIn;
        drawAnimeCutIn(ctx, W, H, ci.elapsed / ci.duration, {
          portraitImg: getArtImage(`portrait_${ci.speaker}`),
          title: ci.title,
          subtitle: ci.subtitle,
          accent: ci.accent,
          bgStart: ci.bgStart,
          bgEnd: ci.bgEnd
        });
      }
    }
  }
}

function drawArchitecturalSignage(ctx, state, furnEff, timeSec, light) {
  ctx.save();

  // Main Center Wall Heritage Signboard (warm espresso wood + brass bevel, generous width for sharp text)
  const sbX = 326;
  const sbY = 16;
  const sbW = 284;
  const sbH = 54;
  ctx.fillStyle = 'rgba(20, 12, 8, 0.56)';
  ctx.fillRect(sbX + 2, sbY + 5, sbW, sbH);

  const sGrd = ctx.createLinearGradient(sbX, sbY, sbX, sbY + sbH);
  sGrd.addColorStop(0, '#5A341C');
  sGrd.addColorStop(1, '#26140A');
  ctx.fillStyle = sGrd;
  ctx.fillRect(sbX, sbY, sbW, sbH);
  ctx.strokeStyle = '#E5B44D';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(sbX, sbY, sbW, sbH);
  ctx.strokeStyle = '#1D100A';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(sbX - 2, sbY - 2, sbW + 4, sbH + 4);

  const signTitle = state.mode === 'sandbox' ? 'KEDAI HOK SENG SANDBOX' : 'KEDAI KOPI HOK SENG';
  ctx.textAlign = 'center';
  ctx.font = `800 15px ${CANVAS_FONT_SANS}`;
  ctx.fillStyle = '#160A05';
  ctx.fillText(signTitle, 469.5, 40.5);
  ctx.fillStyle = '#FFF3CF';
  ctx.fillText(signTitle, 468, 39);

  ctx.font = `700 12px ${CANVAS_FONT_MONO}`;
  ctx.fillStyle = '#160A05';
  ctx.fillText('EST. 1998 • PERANAKAN KOPI', 469, 59);
  ctx.fillStyle = '#F6ECD4';
  ctx.fillText('EST. 1998 • PERANAKAN KOPI', 468, 58);

  // Dynamic Hanging Yellow Lantern Halos (intensify automatically in golden hour & rain/cloudy!)
  const baseGlow = light ? light.lanternGlow : 0.18;
  const pulse = baseGlow + Math.sin(timeSec * 2.2) * 0.04;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const lx of [74, 346, 588, 892]) {
    const radSize = Math.round(52 + baseGlow * 55);
    const rad = ctx.createRadialGradient(lx, 58, 4, lx, 58, radSize);
    rad.addColorStop(0, `rgba(255, 202, 92, ${Math.min(0.68, pulse + 0.12).toFixed(3)})`);
    rad.addColorStop(0.55, `rgba(232, 136, 53, ${(pulse * 0.48).toFixed(3)})`);
    rad.addColorStop(1, 'rgba(232, 136, 53, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(lx - radSize, 58 - radSize, radSize * 2, radSize * 2);
  }
  ctx.restore();

  if (furnEff.hasAC) {
    ctx.fillStyle = 'rgba(18, 36, 52, 0.96)';
    ctx.fillRect(396, 75, 144, 23);
    ctx.strokeStyle = '#8CB8DE';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(396, 75, 144, 23);
    drawPixelUiIcon(ctx, 'snowflake', 411, 86, 14);
    ctx.fillStyle = '#F2F9FF';
    ctx.font = `700 12px ${CANVAS_FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('AC 2PK AKTIF', 424, 91);
  }
  ctx.restore();
}

function stampBgSlice(ctx, bgImg, canvasW, canvasH, x, y, w, h) {
  const scaleX = bgImg.naturalWidth / canvasW;
  const scaleY = bgImg.naturalHeight / canvasH;
  ctx.drawImage(
    bgImg,
    x * scaleX,
    y * scaleY,
    w * scaleX,
    h * scaleY,
    x,
    y,
    w,
    h
  );
}

function formatStaffTag(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/);
  const honorifics = new Set(['kak', 'mas', 'bang', 'pak', 'bu', 'cici', 'koh', 'mbok', 'mba', 'om', 'tante']);
  if (parts.length >= 2 && honorifics.has(parts[0].toLowerCase())) {
    return `${parts[0]} ${parts[1]}`.toUpperCase();
  }
  return (parts[0] || 'STAF').toUpperCase();
}

function drawCounterPlaques(ctx) {
  ctx.save();
  ctx.textAlign = 'left';

  // Unified Service Counter Plaque (crisp HiDPI typography + high-contrast espresso-jade capsule)
  ctx.fillStyle = 'rgba(16, 36, 28, 0.97)';
  ctx.beginPath();
  ctx.roundRect(58, 234, 268, 25, 5);
  ctx.fill();
  ctx.strokeStyle = '#E5B44D';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  drawPixelUiIcon(ctx, 'coffee', 73, 246, 15);
  ctx.font = `800 12px ${CANVAS_FONT_MONO}`;
  ctx.fillStyle = '#0D0805';
  ctx.fillText('SEDUH • KASIR • TAKE-OUT', 89, 252);
  ctx.fillStyle = '#FFF5D6';
  ctx.fillText('SEDUH • KASIR • TAKE-OUT', 88, 251);

  // Bookkeeping Desk Plaque (warm espresso wood + brass border)
  ctx.fillStyle = 'rgba(26, 15, 10, 0.97)';
  ctx.beginPath();
  ctx.roundRect(750, 234, 186, 25, 5);
  ctx.fill();
  ctx.strokeStyle = '#E5B44D';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  drawPixelUiIcon(ctx, 'ledger', 766, 246, 15);
  ctx.font = `800 12px ${CANVAS_FONT_MONO}`;
  ctx.fillStyle = '#0D0805';
  ctx.fillText('MEJA PEMBUKUAN', 782, 252);
  ctx.fillStyle = '#FFF7E4';
  ctx.fillText('MEJA PEMBUKUAN', 781, 251);

  ctx.restore();
}

function drawInstalledUpgrades(ctx, state, furnEff, atlas, timeSec) {
  ctx.save();
  // 1. Wall-Mounted AC Split 2PK on upper right-center wall (NEVER takes floor seating!)
  if (furnEff.hasAC) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.beginPath();
    ctx.roundRect(622, 32, 92, 26, 6);
    ctx.fill();
    const acGrd = ctx.createLinearGradient(620, 26, 620, 52);
    acGrd.addColorStop(0, '#ffffff');
    acGrd.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = acGrd;
    ctx.beginPath();
    ctx.roundRect(620, 26, 92, 26, 6);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(628, 43, 76, 5);
    ctx.fillStyle = '#38bdf8';
    ctx.font = `700 10px ${CANVAS_FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText('18°C', 705, 39);
    // Gentle animated cool breeze waves (positive modulo safe!)
    const wave = (((timeSec * 18) % 14) + 14) % 14;
    ctx.strokeStyle = `rgba(125, 211, 252, ${0.55 - wave / 28})`;
    ctx.lineWidth = 1.6;
    for (const bx of [640, 666, 692]) {
      ctx.beginPath();
      ctx.moveTo(bx, 54 + wave);
      ctx.quadraticCurveTo(bx - 4, 60 + wave, bx, 66 + wave);
      ctx.stroke();
    }
  }

  // 2. Wall-Mounted WiFi & Charging Station on central jade wall
  if (furnEff.hasWifi) {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(330, 127, 46, 23, 5);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const blink = Math.sin(timeSec * 5) > 0;
    ctx.fillStyle = blink ? '#4ade80' : '#15803d';
    ctx.beginPath();
    ctx.arc(340, 138, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7dd3fc';
    ctx.font = `700 10px ${CANVAS_FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('WiFi', 359, 142);
  }

  // 3. Kitchen Auto-Toaster mounted right on the Left Kitchen Prep Counter!
  if (furnEff.hasToaster && atlas.toaster_auto) {
    ctx.drawImage(atlas.toaster_auto, 54, 146, 44, 40);
  }

  // 4. Pro Brass Ketel Upgrade glow & extra steam on Left Coffee Bar!
  if (furnEff.hasKetelPro) {
    const glow = 0.22 + Math.abs(Math.sin(timeSec * 3)) * 0.1;
    const rad = ctx.createRadialGradient(112, 122, 6, 112, 122, 42);
    rad.addColorStop(0, `rgba(255, 215, 100, ${glow})`);
    rad.addColorStop(1, 'rgba(255, 215, 100, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(70, 80, 84, 84);
  }

  // 5. Commercial Fridge & Freezer installed neatly at Right Pantry corner (next to Pak Hok!)
  if (furnEff.hasFreezer && atlas.kulkas_freezer) {
    ctx.drawImage(atlas.kulkas_freezer, 694, 136, 54, 52);
  }

  // 6. Ojol Pickup Rack mounted right at the Take-Out corner of the Left Counter!
  if (furnEff.hasOjolBooth && atlas.booth_ojol) {
    ctx.drawImage(atlas.booth_ojol, 270, 174, 48, 44);
  }

  // 7. In-House Mini Coffee Roaster in Left Kitchen Back Counter!
  if (furnEff.hasRoaster && atlas.mesin_roaster) {
    ctx.drawImage(atlas.mesin_roaster, 198, 128, 44, 40);
  }

  // 8. Digital POS & QRIS Stand on Right Cashier Counter!
  if (furnEff.hasPosQris && atlas.sistem_pos_qris) {
    ctx.drawImage(atlas.sistem_pos_qris, 766, 178, 44, 40);
  }

  // 9. 24-Hour Security CCTV Camera mounted on Upper-Left Wall!
  if (furnEff.hasCctv && atlas.cctv_keamanan) {
    ctx.drawImage(atlas.cctv_keamanan, 260, 22, 46, 42);
  }

  ctx.restore();
}

function drawFurnitureShadow(ctx, x, y, rx, ry, light) {
  const sx = Math.round(x + (light?.shadowOffsetX || 0));
  const sy = Math.round(y + 13);
  ctx.save();
  ctx.fillStyle = light?.isRain ? 'rgba(24, 34, 56, 0.4)' : 'rgba(42, 26, 20, 0.34)';
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSingleFurniture(ctx, id, x, y, slotA, slotB, maxActiveTables, sim, timeSec, light, atlas) {
  // Sized strictly inside the 104x42 interior grid cell so adjacent rows & front wall NEVER clip!
  if (id === 'meja_marmer') {
    const isBlocked = slotA >= maxActiveTables;
    drawFurnitureShadow(ctx, x, y, 28, 9, light);
    ctx.drawImage(atlas.meja_marmer, x - 36, y - 21, 72, 42);
    if (sim?.tables?.[slotA]) drawCupOnTable(ctx, x, y - 5, timeSec);
    if (isBlocked) drawDisputeTape(ctx, x, y);
    if (sim?.tableCoins?.[slotA] > 0) drawCoinSparkle(ctx, x, y - 20, timeSec, slotA);
  } else if (id === 'sofa_vintage' || id === 'meja_bar_jendela') {
    const isBlocked = slotA >= maxActiveTables;
    drawFurnitureShadow(ctx, x, y, 31, 9, light);
    ctx.drawImage(atlas[id], x - 38, y - 21, 76, 42);
    if (sim?.tables?.[slotA]) drawCupOnTable(ctx, x, id === 'sofa_vintage' ? y + 8 : y - 4, timeSec);
    if (isBlocked) drawDisputeTape(ctx, x, y);
    if (sim?.tableCoins?.[slotA] > 0) drawCoinSparkle(ctx, x, y - 20, timeSec, slotA);
  } else if (id === 'meja_komunal') {
    const isBlocked = slotA >= maxActiveTables;
    drawFurnitureShadow(ctx, x, y, 34, 10, light);
    ctx.drawImage(atlas.meja_komunal, x - 42, y - 21, 84, 42);
    if (sim?.tables?.[slotA]) drawCupOnTable(ctx, x - 15, y - 4, timeSec);
    if (sim?.tables?.[slotB]) drawCupOnTable(ctx, x + 15, y - 4, timeSec + 0.5);
    if (isBlocked) drawDisputeTape(ctx, x, y);
    const coinAmt = (sim?.tableCoins?.[slotA] || 0) + (sim?.tableCoins?.[slotB] || 0);
    if (coinAmt > 0) drawCoinSparkle(ctx, x, y - 20, timeSec, slotA);
  } else if (id === 'lampion_peranakan') {
    const glow = (light?.lanternGlow || 0.22) + Math.sin(timeSec * 2.5) * 0.05;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rad = ctx.createRadialGradient(x, y - 8, 4, x, y - 8, 46);
    rad.addColorStop(0, `rgba(255, 202, 92, ${Math.min(0.62, glow + 0.12).toFixed(3)})`);
    rad.addColorStop(1, 'rgba(232, 136, 53, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(x - 46, y - 54, 92, 92);
    ctx.restore();
    drawFurnitureShadow(ctx, x, y, 16, 6, light);
    ctx.drawImage(atlas.lampion_peranakan, x - 24, y - 23, 48, 44);
  } else if (atlas[id]) {
    drawFurnitureShadow(ctx, x, y, 20, 7, light);
    ctx.drawImage(atlas[id], x - 26, y - 22, 52, 44);
    if (id === 'ketel_pro') {
      const prog = (timeSec * 0.9) % 1;
      ctx.fillStyle = `rgba(255, 248, 232, ${((1 - prog) * 0.55).toFixed(3)})`;
      ctx.fillRect(Math.round(x - 9 + Math.sin(timeSec * 4) * 2), Math.round(y - 20 - prog * 14), 4, 4);
    }
  }
}

function drawLiveKitchenSteam(ctx, timeSec, furnEff = {}) {
  ctx.save();
  const sources = [[112, 92], [186, 134]];
  if (furnEff.hasRoaster) sources.push([218, 132]);
  for (const [bx, by] of sources) {
    for (let i = 0; i < 4; i++) {
      const prog = (((timeSec * 0.62 + i * 0.25) % 1) + 1) % 1;
      const sx = Math.round(bx + Math.sin(timeSec * 3.2 + i * 1.8) * 4);
      const sy = Math.round(by - prog * 28);
      const sz = prog < 0.45 ? 4 : 6;
      ctx.globalAlpha = (1 - prog) * 0.46;
      ctx.fillStyle = '#FFF8E8';
      ctx.fillRect(sx - Math.floor(sz / 2), sy - Math.floor(sz / 2), sz, sz);
    }
  }
  ctx.restore();
}

function drawCupOnTable(ctx, x, y, timeSec = 0) {
  const cx = Math.round(x);
  const cy = Math.round(y);
  ctx.fillStyle = '#2A1A14';
  ctx.fillRect(cx - 6, cy + 1, 12, 4);
  ctx.fillStyle = '#F4E7CB';
  ctx.fillRect(cx - 5, cy + 2, 10, 2);
  ctx.fillStyle = '#2A1A14';
  ctx.fillRect(cx - 5, cy - 5, 10, 7);
  ctx.fillStyle = '#FFF8E8';
  ctx.fillRect(cx - 4, cy - 4, 8, 5);
  ctx.fillStyle = '#2E7D63';
  ctx.fillRect(cx - 4, cy - 2, 8, 2);
  ctx.fillStyle = '#5C3A21';
  ctx.fillRect(cx - 3, cy - 4, 6, 2);
  // Living rising pixel coffee steam curl from hot cup!
  const sp = (((timeSec * 0.8 + cx * 0.03) % 1) + 1) % 1;
  ctx.fillStyle = `rgba(255, 248, 232, ${((1 - sp) * 0.62).toFixed(3)})`;
  ctx.fillRect(cx - 1 + Math.round(Math.sin(timeSec * 4 + cx) * 2), Math.round(cy - 8 - sp * 10), 2, 3);
}

function drawKopitiamCat(ctx, x, y, t, heartTime = 0) {
  const breath = Math.sin(t * 2.6) * 0.9;
  ctx.save();
  ctx.translate(x, y);
  // Soft shadow
  ctx.fillStyle = 'rgba(25, 15, 8, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Curled calico tabby body
  ctx.fillStyle = '#e89643';
  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 1 - breath * 0.4, 13, 8 + breath * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Cream belly & calico patch
  ctx.fillStyle = '#fff5e4';
  ctx.beginPath();
  ctx.ellipse(-4, 2, 6, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c3a21';
  ctx.beginPath();
  ctx.ellipse(5, -1, 4.5, 3.2, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Cute sleeping head + ears
  ctx.fillStyle = '#f0a654';
  ctx.beginPath();
  ctx.arc(-8, -3, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-13, -7); ctx.lineTo(-11, -13); ctx.lineTo(-8, -8);
  ctx.moveTo(-6, -8); ctx.lineTo(-3, -13); ctx.lineTo(-2, -6);
  ctx.fill();
  ctx.stroke();
  // Closed happy eyes
  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(-10, -3, 1.8, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-5.5, -3, 1.8, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  // Floating tiny zZz or happy pink hearts when petted!
  if (heartTime > 0) {
    ctx.fillStyle = `rgba(255, 110, 150, ${Math.min(1, heartTime)})`;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥', -8, -18 - (1.6 - heartTime) * 14);
    ctx.fillText('♥', 8, -14 - (1.6 - heartTime) * 10);
  } else {
    const zp = (((t * 0.55) % 1) + 1) % 1;
    ctx.fillStyle = `rgba(255, 240, 200, ${(1 - zp) * 0.88})`;
    ctx.font = `700 10.5px ${CANVAS_FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('z', -14 - zp * 5, -14 - zp * 14);
  }
  ctx.restore();
}

function drawLiveOpsBanners(ctx, W, sim, t) {
  ctx.save();
  // Active Barista Fokus Seduh visual feedback (counter brew aura + focused customer ring)
  if (sim.baristaBoostLeft > 0) {
    const glowPulse = 0.22 + Math.abs(Math.sin(t * 7)) * 0.16;
    const grd = ctx.createRadialGradient(
      UNIFIED_COUNTER_POS.x,
      UNIFIED_COUNTER_POS.y - 6,
      14,
      UNIFIED_COUNTER_POS.x,
      UNIFIED_COUNTER_POS.y - 6,
      115
    );
    grd.addColorStop(0, `rgba(255, 224, 102, ${glowPulse})`);
    grd.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(UNIFIED_COUNTER_POS.x, UNIFIED_COUNTER_POS.y - 6, 115, 0, Math.PI * 2);
    ctx.fill();

    if (sim.focusedCustomerId != null) {
      const target = sim.customers?.find(
        (c) => c.id === sim.focusedCustomerId && (c.state === 'queue' || c.state === 'waiting_takeout')
      );
      if (target) {
        ctx.save();
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(target.x, target.y + 4, 22 + Math.sin(t * 9) * 2.5, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Live Combo Streak Pill (wood & brass pixel style, zero OS emoji!)
  if (sim.comboStreak >= 2) {
    ctx.save();
    ctx.translate(166, 64);
    ctx.fillStyle = 'rgba(28, 17, 12, 0.95)';
    ctx.strokeStyle = sim.comboStreak >= 5 ? '#F5B841' : '#52B788';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-72, -14, 144, 28, 5);
    ctx.fill();
    ctx.stroke();
    drawPixelUiIcon(ctx, 'fire', -54, 0, 14);
    ctx.fillStyle = sim.comboStreak >= 5 ? '#FFF0C8' : '#8BF5CB';
    ctx.font = `800 12px ${CANVAS_FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText(`COMBO x${sim.comboStreak}!`, -40, 4);
    ctx.restore();
  }

  // Active Gaming YouTuber LIVE Stream Banner
  const liveVip = sim.customers?.find((c) => c.isVip && c.state !== 'gone');
  if (liveVip && liveVip.vipData) {
    const vd = liveVip.vipData;
    const viewersK = ((liveVip.liveViewers || vd.baseViewers) / 1000).toFixed(1);
    const blink = Math.sin(t * 7) > -0.25;
    const text = `LIVE: ${vd.name.toUpperCase()} (${viewersK}K) • OST ${vd.bgmLabel || 'KHAS'}`;
    ctx.font = `700 11.5px ${CANVAS_FONT_MONO}`;
    const bw = Math.round(Math.max(350, Math.min(680, ctx.measureText(text).width + 48)));
    ctx.fillStyle = 'rgba(28, 15, 17, 0.96)';
    ctx.strokeStyle = vd.accent || '#E85D5D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(Math.round(W / 2 - bw / 2), 92, bw, 26, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = blink ? '#EF4444' : '#7F1D1D';
    ctx.fillRect(Math.round(W / 2 - bw / 2 + 12), 101, 8, 8);
    ctx.fillStyle = '#FFF5DE';
    ctx.textAlign = 'center';
    ctx.fillText(text, Math.round(W / 2 + 8), 109);
  } else if (sim.viralBoostMinutes > 0) {
    ctx.fillStyle = 'rgba(110, 48, 16, 0.96)';
    ctx.strokeStyle = '#F5B841';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(Math.round(W / 2 - 165), 92, 330, 26, 5);
    ctx.fill();
    ctx.stroke();
    drawPixelUiIcon(ctx, 'fire', Math.round(W / 2 - 148), 105, 14);
    ctx.fillStyle = '#FFF5DE';
    ctx.font = `800 11.5px ${CANVAS_FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${sim.viralStreamerLabel || 'KEDAI VIRAL!'} PELANGGAN +45%`, Math.round(W / 2 + 8), 109);
  } else if (sim.isRushHour && sim.isRushHour()) {
    ctx.fillStyle = 'rgba(104, 24, 24, 0.95)';
    ctx.strokeStyle = '#F5B841';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(Math.round(W / 2 - 140), 92, 280, 26, 5);
    ctx.fill();
    ctx.stroke();
    drawPixelUiIcon(ctx, 'bolt', Math.round(W / 2 - 122), 105, 14);
    ctx.fillStyle = '#FFF2CC';
    ctx.font = `800 11.5px ${CANVAS_FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('JAM SIBUK — PESANAN RAMAI!', Math.round(W / 2 + 8), 109);
  }
  ctx.restore();
}

function drawEditorGridOverlay(ctx, state, editorOpts) {
  const { hoverCell, selectedItemId } = editorOpts;
  for (let r = 0; r < FLOOR_GRID_ROWS; r++) {
    for (let c = 0; c < FLOOR_GRID_COLS; c++) {
      const x = GRID_ORIGIN_X + c * GRID_CELL_W;
      const y = GRID_ORIGIN_Y + r * GRID_CELL_H;
      const isHovered = hoverCell && hoverCell.col === c && hoverCell.row === r;
      const occupied = (state.placedFurniture || []).some((f) => f.col === c && f.row === r);

      ctx.strokeStyle = 'rgba(255, 209, 102, 0.48)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 2, y + 2, GRID_CELL_W - 4, GRID_CELL_H - 4);

      if (isHovered) {
        if (selectedItemId) {
          ctx.fillStyle = occupied ? 'rgba(232, 93, 93, 0.45)' : 'rgba(69, 209, 158, 0.45)';
          ctx.fillRect(x + 2, y + 2, GRID_CELL_W - 4, GRID_CELL_H - 4);
          ctx.strokeStyle = occupied ? '#ff8585' : '#45d19e';
          ctx.lineWidth = 3;
          ctx.strokeRect(x + 2, y + 2, GRID_CELL_W - 4, GRID_CELL_H - 4);
        } else if (occupied) {
          ctx.fillStyle = 'rgba(255, 209, 102, 0.38)';
          ctx.fillRect(x + 2, y + 2, GRID_CELL_W - 4, GRID_CELL_H - 4);
        }
      }
    }
  }
}

function drawSidewalkEvents(ctx, W, state, timeSec) {
  if (state.minigameResults?.day1_banner === true) {
    ctx.fillStyle = '#2B160C';
    ctx.fillRect(284, 510, 122, 38);
    ctx.strokeStyle = '#E5B44D';
    ctx.lineWidth = 2;
    ctx.strokeRect(284, 510, 122, 38);
    drawPixelUiIcon(ctx, 'coffee', 300, 524, 14);
    ctx.fillStyle = '#FFF5DE';
    ctx.font = `700 11px ${CANVAS_FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('KOPI HOK', 312, 527);
    ctx.textAlign = 'center';
    ctx.fillText('OTENTIK 1998', 345, 542);
  } else if (state.dayModifiers?.bryanBannerPenalty) {
    ctx.fillStyle = '#9E1F53';
    ctx.fillRect(178, 512, 224, 34);
    ctx.strokeStyle = '#5EEAD4';
    ctx.lineWidth = 2;
    ctx.strokeRect(178, 512, 224, 34);
    ctx.fillStyle = '#FFFDF5';
    ctx.font = `800 11.5px ${CANVAS_FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('BRYAN CAFE DISKON 50%!', 290, 533);
  }

  if (state.dayModifiers?.jukirPenalty) {
    const jx = Math.round(635 + Math.sin(timeSec * 2) * 28);
    if (!drawCustomFullBodySprite(ctx, 'jukir', jx, 558, { targetHeight: 60, walkPhase: timeSec * 4, t: timeSec })) {
      drawDetailedCharacter(ctx, jx, 558, { shirt: '#E06D2B', hair: '#2A1A14', personaId: 'jukir_vest', profile: true, walkPhase: timeSec * 4, scale: 0.88 });
    }
    drawLabelTag(ctx, jx, 488, 'PUNGLI 5%', '#FFB76B');
  }

  if (state.dayModifiers?.ormasBanner) {
    ctx.fillStyle = '#8C2323';
    ctx.fillRect(556, 512, 218, 34);
    ctx.strokeStyle = '#F5B841';
    ctx.lineWidth = 2;
    ctx.strokeRect(556, 512, 218, 34);
    drawPixelUiIcon(ctx, 'warning', 574, 529, 14);
    drawPixelUiIcon(ctx, 'warning', 756, 529, 14);
    ctx.fillStyle = '#FFF2CC';
    ctx.font = `800 11.5px ${CANVAS_FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('SPANDUK ORMAS', 665, 533);
  }

  if (state.campaigns?.brosur_kampus > 0) {
    ctx.fillStyle = '#203B6B';
    ctx.fillRect(68, 514, 140, 32);
    ctx.strokeStyle = '#F5B841';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(68, 514, 140, 32);
    drawPixelUiIcon(ctx, 'megaphone', 83, 530, 14);
    ctx.fillStyle = '#FFF2CC';
    ctx.font = `800 11px ${CANVAS_FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText('PROMO KAMPUS', 96, 534);
  }

  if (state.mode === 'story') {
    ctx.fillStyle = 'rgba(24, 24, 42, 0.95)';
    ctx.fillRect(W - 224, 544, 210, 28);
    ctx.strokeStyle = '#E85D9C';
    ctx.lineWidth = 2;
    ctx.strokeRect(W - 224, 544, 210, 28);
    ctx.fillStyle = '#5EEAD4';
    ctx.font = `800 11.5px ${CANVAS_FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('BRYAN CAFE SEBERANG', W - 119, 562);
  }
}

function drawCustomerBody(ctx, c, timeSec) {
  const isMoving = c.state === 'entering' || c.state === 'leaving' || c.state === 'walking_table';

  // Glowing Livestream Ring-Light / VIP Spotlight Aura under Gaming YouTubers!
  if (c.isVip) {
    const pulse = 0.3 + Math.abs(Math.sin(timeSec * 5.5)) * 0.18;
    const rad = ctx.createRadialGradient(c.x, c.y - 16, 4, c.x, c.y - 16, 36);
    rad.addColorStop(0, `rgba(255, 110, 145, ${pulse})`);
    rad.addColorStop(0.55, `rgba(255, 215, 90, ${pulse * 0.65})`);
    rad.addColorStop(1, 'rgba(255, 215, 90, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(c.x - 38, c.y - 54, 76, 76);
  }

  if (!drawCustomFullBodySprite(ctx, c.persona.id, c.x, c.y, {
    targetHeight: c.isVip ? 68 : 62,
    walkPhase: isMoving ? timeSec * 9 : 0,
    facing: c.facing || 1,
    t: timeSec
  })) {
    drawDetailedCharacter(ctx, c.x, c.y, {
      shirt: c.persona.shirtColor,
      hair: c.persona.hairColor,
      helmet: c.persona.id === 'ojol',
      glasses: c.persona.id === 'engkong' || c.persona.id === 'vip_deankt' || c.persona.id === 'vip_luthfi',
      mustache: c.persona.id === 'engkong' || c.persona.id === 'vip_deankt',
      personaId: c.persona.id,
      seated: c.state === 'seated',
      holdingLiveCam: Boolean(c.isVip),
      carryingCup: c.state === 'walking_table' || (c.state === 'leaving' && c.isTakeOut && c.emote === '😋'),
      walkPhase: isMoving ? timeSec * 9 : 0,
      scale: c.isVip ? 0.96 : 0.88
    });
  }

  // Floating Live-Chat Stream Reactions rising next to Streaming YouTubers (clean pixel text, no OS emojis!)
  if (c.isVip && c.vipData && (c.state === 'queue' || c.state === 'seated' || c.state === 'waiting_takeout')) {
    const rawReactions = c.vipData.chatReactions || ['HYPE!', 'GG!', 'MANTAP!'];
    const reactions = rawReactions.map((r) => {
      const stripped = String(r || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '').trim();
      return stripped || 'HYPE!';
    });
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const p = (((timeSec * 0.65 + i * 0.33) % 1) + 1) % 1;
      const rx = Math.round(c.x + 22 + Math.sin(timeSec * 3.5 + i * 2.1) * 7);
      const ry = Math.round(c.y - 24 - p * 44);
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.94;
      ctx.font = `700 10.5px ${CANVAS_FONT_MONO}`;
      ctx.textAlign = 'left';
      const label = reactions[(Math.floor(timeSec * 0.65) + i) % reactions.length];
      ctx.fillStyle = '#1E100A';
      ctx.fillText(label, rx + 1, ry + 1);
      ctx.fillStyle = i === 0 ? (c.vipData.accent || '#FAD4A6') : '#FFF8E8';
      ctx.fillText(label, rx, ry);
    }
    ctx.restore();
    if (c.state === 'seated') {
      drawAnimeSparkleStar(ctx, Math.round(c.x - 18), Math.round(c.y - 42), 5 + Math.abs(Math.sin(timeSec * 8)) * 4, '#FFF1C9', c.vipData.accent || '#F5B841');
    }
  }
}

function collectCustomerOverlays(ctx, c, timeSec, out) {
  if (c.isVip) {
    const vd = c.vipData;
    const viewersK = vd ? `${((c.liveViewers || vd.baseViewers) / 1000).toFixed(1)}K` : 'LIVE';
    const label = vd ? `LIVE ${vd.shortName} • ${viewersK}` : '🌟 VIP LIVE';
    out.push({
      x: c.x, y: c.y - 86, w: 150, h: 21,
      draw: (bx, by) => {
        ctx.save();
        ctx.font = `700 11px ${CANVAS_FONT_MONO}`;
        const tw = ctx.measureText(label).width + 24;
        ctx.fillStyle = 'rgba(20, 10, 14, 0.95)';
        ctx.strokeStyle = vd?.accent || '#ef4444';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(bx - tw / 2, by - 14, tw, 20, 5);
        ctx.fill();
        ctx.stroke();
        // Blinking red LIVE dot
        ctx.fillStyle = Math.sin(timeSec * 8) > -0.2 ? '#ef4444' : '#7f1d1d';
        ctx.beginPath();
        ctx.arc(bx - tw / 2 + 9, by - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff8f5';
        ctx.textAlign = 'left';
        ctx.fillText(label, bx - tw / 2 + 17, by);
        ctx.restore();
      }
    });
  }

  if (c.state === 'queue' || c.state === 'waiting_takeout') {
    const patienceRatio = Math.max(0, c.patienceLeft / c.maxPatience);
    out.push({
      x: c.x, y: c.y - 66, w: 46, h: 30,
      draw: (bx, by) => {
        const ix = Math.round(bx);
        const iy = Math.round(by);
        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(ix - 21, iy - 15, 42, 23);
        ctx.fillStyle = '#F4E7CB';
        ctx.fillRect(ix - 19, iy - 13, 38, 19);
        ctx.strokeStyle = c.isVip ? '#D9A441' : patienceRatio < 0.35 ? '#C93B3B' : c.isTakeOut ? '#2E7D63' : '#7A4A28';
        ctx.lineWidth = 2;
        ctx.strokeRect(ix - 20, iy - 14, 40, 21);

        const iconId = patienceRatio < 0.3 ? 'anger' : c.isVip ? 'camera' : mapEmojiToPixelIcon(c.orderIcon);
        drawPixelUiIcon(ctx, iconId, ix, iy - 4, 16);

        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(ix - 17, iy + 9, 34, 4);
        ctx.fillStyle = patienceRatio > 0.5 ? '#52B788' : patienceRatio > 0.25 ? '#F5B841' : '#C93B3B';
        ctx.fillRect(ix - 17, iy + 9, Math.round(34 * patienceRatio), 4);
      }
    });
  } else if (c.state === 'seated' && c.chatter) {
    ctx.save();
    ctx.font = `700 11.5px ${CANVAS_FONT_SANS}`;
    const lines = wrapBubbleLines(ctx, c.chatter, 224);
    const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width), 56);
    ctx.restore();
    const tw = Math.min(256, Math.ceil(maxLineW) + 22);
    const lineH = 15;
    const bh = Math.round(lines.length * lineH + 12);
    const isVipBubble = Boolean(c.isVip && c.vipData);
    out.push({
      x: c.x, y: c.y - 62 - (lines.length - 1) * 8, w: tw + 8, h: bh + 6,
      draw: (bx, by) => {
        ctx.save();
        ctx.font = `700 11.5px ${CANVAS_FONT_SANS}`;
        const tx = Math.round(Math.max(12 + tw / 2, Math.min(948 - tw / 2, bx)));
        const topY = Math.round(Math.max(16, by - bh / 2));
        ctx.fillStyle = isVipBubble ? 'rgba(32, 19, 27, 0.96)' : '#F8EED6';
        ctx.strokeStyle = isVipBubble ? (c.vipData.accent || '#F5B841') : '#4A2B18';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(Math.round(tx - tw / 2), topY, tw, bh, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isVipBubble ? '#FFF8E8' : '#24140B';
        ctx.textAlign = 'center';
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, tx, Math.round(topY + 15 + idx * lineH));
        });
        ctx.restore();
      }
    });
  } else if (c.emote) {
    out.push({
      x: c.x, y: c.y - 54, w: 30, h: 24,
      draw: (bx, by) => {
        const ix = Math.round(bx);
        const iy = Math.round(by);
        ctx.save();
        ctx.fillStyle = '#F4E7CB';
        ctx.strokeStyle = '#2A1A14';
        ctx.lineWidth = 2;
        ctx.fillRect(ix - 11, iy - 11, 22, 20);
        ctx.strokeRect(ix - 11, iy - 11, 22, 20);
        drawPixelUiIcon(ctx, mapEmojiToPixelIcon(c.emote), ix, iy - 1, 14);
        ctx.restore();
      }
    });
  }
}

function wrapBubbleLines(ctx, text, maxW = 210) {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width <= maxW || !cur) {
      cur = test;
    } else {
      lines.push(cur);
      cur = w;
      if (lines.length >= 2) break;
    }
  }
  if (cur) lines.push(cur);
  // Safety trim if single huge word exceeds maxW
  return lines.slice(0, 3).map((ln) => {
    if (ctx.measureText(ln).width <= maxW + 14) return ln;
    let s = ln;
    while (s.length > 6 && ctx.measureText(`${s}…`).width > maxW + 10) s = s.slice(0, -1);
    return `${s}…`;
  });
}

function drawDeoverlappedBubbles(ctx, bubbles) {
  if (!bubbles || bubbles.length === 0) return;
  const placed = [];
  for (const b of bubbles) {
    let bx = Math.max(26, Math.min(934, b.x));
    let by = Math.max(26, b.y);
    for (let tries = 0; tries < 4; tries++) {
      let collided = false;
      for (const p of placed) {
        if (Math.abs(bx - p.x) < (b.w + p.w) * 0.48 && Math.abs(by - p.y) < (b.h + p.h) * 0.56) {
          by = Math.max(20, by - Math.max(18, p.h * 0.78));
          collided = true;
          break;
        }
      }
      if (!collided) break;
    }
    placed.push({ x: bx, y: by, w: b.w, h: b.h });
    b.draw(bx, by);
  }
}

function drawDisputeTape(ctx, x, y) {
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 14);
  ctx.lineTo(x + 30, y + 12);
  ctx.stroke();
  ctx.fillStyle = 'rgba(130, 22, 34, 0.94)';
  ctx.beginPath();
  ctx.roundRect(x - 36, y + 12, 72, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#FFF5DE';
  ctx.font = `800 11px ${CANVAS_FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText('SENGKETA', x, y + 25);
}

function drawCoinSparkle(ctx, x, y, timeSec, seed) {
  const bob = Math.round(Math.sin(timeSec * 6.5 + seed) * 3);
  drawPixelUiIcon(ctx, 'coin', Math.round(x), Math.round(y + bob), 18);
}

function drawLabelTag(ctx, x, y, text, color, iconId = null) {
  ctx.save();
  ctx.font = `800 12.5px ${CANVAS_FONT_SANS}`;
  const iconSpace = iconId ? 17 : 0;
  const tw = Math.round(ctx.measureText(text).width + 18 + iconSpace);
  const th = 23;
  const rx = Math.round(Math.max(8, Math.min(952 - tw, x - tw / 2)));
  const ry = Math.round(y - 16);
  ctx.fillStyle = 'rgba(18, 10, 7, 0.96)';
  ctx.beginPath();
  ctx.roundRect(rx, ry, tw, th, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(229, 180, 77, 0.92)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  if (iconId) {
    drawPixelUiIcon(ctx, iconId, rx + 12, ry + 11.5, 13);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0D0704';
  ctx.fillText(text, rx + 10 + iconSpace, ry + 17);
  ctx.fillStyle = color;
  ctx.fillText(text, rx + 9 + iconSpace, ry + 16);
  ctx.restore();
}

function drawAtmosphereAndWeather(ctx, W, H, weather, gameHour, timeSec, weatherFx, lightObj = null) {
  const light = lightObj || getShopLightingState(gameHour, weather);

  // 1. Dynamic Window Sunbeams (06:30..11:00 Golden Morning) + Afternoon Golden Hour (14:00..17:00)
  if (!light.isRain) {
    if (light.morningRayAlpha > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const shift = light.sunShiftX;
      const g = ctx.createLinearGradient(0, 250, 0, 500);
      g.addColorStop(0, `rgba(255, 241, 194, ${light.morningRayAlpha.toFixed(3)})`);
      g.addColorStop(1, 'rgba(255, 241, 194, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(75 + shift, 480);
      ctx.lineTo(315 + shift, 480);
      ctx.lineTo(410, 245);
      ctx.lineTo(175, 245);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(615 + shift, 480);
      ctx.lineTo(860 + shift, 480);
      ctx.lineTo(920, 245);
      ctx.lineTo(690, 245);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (light.sunsetAlpha > 0.01) {
      const sg = ctx.createLinearGradient(0, 0, W, H);
      sg.addColorStop(0, `rgba(242, 166, 90, ${light.sunsetAlpha.toFixed(3)})`);
      sg.addColorStop(0.6, `rgba(200, 100, 82, ${(light.sunsetAlpha * 0.62).toFixed(3)})`);
      sg.addColorStop(1, `rgba(59, 41, 56, ${(light.sunsetAlpha * 0.85).toFixed(3)})`);
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, W, H);
    }

    // Floating integer-snapped golden dust motes in window sunlight
    if (weatherFx?.motes) {
      ctx.fillStyle = light.sunsetAlpha > 0.05 ? 'rgba(255, 216, 138, 0.56)' : 'rgba(255, 241, 194, 0.48)';
      for (const m of weatherFx.motes) {
        const mx = Math.round(m.x + Math.sin(timeSec * 0.85 + m.phase) * 14);
        const my = Math.round(140 + ((m.y - timeSec * m.spd + 600) % 290));
        ctx.fillRect(mx, my, 2, 2);
      }
    }
  }

  // 2. Cozy Warm Hanging Lantern Pools onto Shop Floor in Late Afternoon or Rain!
  if (light.lanternGlow >= 0.28) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const floorGlow = (light.lanternGlow - 0.2) * 0.42;
    for (const [fx, fy] of [[186, 220], [480, 310], [780, 230]]) {
      const fg = ctx.createRadialGradient(fx, fy, 8, fx, fy, 128);
      fg.addColorStop(0, `rgba(255, 202, 92, ${floorGlow.toFixed(3)})`);
      fg.addColorStop(1, 'rgba(232, 136, 53, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(fx - 128, fy - 128, 256, 256);
    }
    ctx.restore();
  }

  // 3. Pixel Rain Outside the Front Glass & Wet Sidewalk (Interior Stays Cozy!)
  if (light.isRain) {
    // Cool ambient rain tint
    ctx.fillStyle = 'rgba(24, 34, 56, 0.26)';
    ctx.fillRect(0, 0, W, H);
    // Crisp slanted pixel rain drops outside glass (front sidewalk y >= 412 + front glass bands)
    ctx.fillStyle = 'rgba(140, 184, 222, 0.62)';
    if (weatherFx?.rain) {
      for (const drop of weatherFx.rain) {
        const rawY = (drop.y + timeSec * drop.spd) % H;
        const x = Math.round((drop.x - timeSec * drop.spd * 0.28 + W * 10) % W);
        // Concentrate visible falling streaks outside front windows/sidewalk (y >= 404 or side glass edges)
        if (rawY >= 404 || x < 42 || x > W - 42) {
          const y = Math.round(rawY);
          ctx.fillRect(x, y, 2, 5);
          ctx.fillRect(x - 1, y + 5, 2, 5);
        }
      }
    }
    // Crisp pixel puddle ripples on wet front sidewalk!
    ctx.strokeStyle = 'rgba(140, 184, 222, 0.48)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const rp = (((timeSec * 1.4 + i * 0.37) % 1) + 1) % 1;
      const rx = Math.round(110 + i * 145);
      const ry = Math.round(548 + (i % 2) * 16);
      ctx.beginPath();
      ctx.ellipse(rx, ry, Math.max(1, Math.round(rp * 15)), Math.max(1, Math.round(rp * 4)), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (light.isHot) {
    const grd = ctx.createLinearGradient(0, 0, W, H);
    grd.addColorStop(0, 'rgba(245, 184, 65, 0.14)');
    grd.addColorStop(1, 'rgba(232, 126, 56, 0.08)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
  }
}
