// KOHPITIAM — Living Interactive Isometric City Map (Peta Kota & Ekspansi Multi-Cabang)

import { BRANCH_CATALOG } from '../data/gameData.js';
import { getBranchDailyProjection } from '../engine/state.js';
import { drawPixelUiIcon } from './pixelArtAtlas.js';

export const MAP_LOCATIONS = [
  {
    id: 'pusat_pecinan',
    isMain: true,
    name: 'Cabang 1: Kedai Hok Seng Pusat',
    district: 'Jl. Pecinan Raya',
    x: 195,
    y: 235,
    color: '#F5B841',
    icon: 'lantern',
    demographics: 'Engkong 35% • Pekerja 35% • Mahasiswa 30%'
  },
  {
    id: 'cabang_kampus',
    isMain: false,
    name: 'Cabang 2: Kios Kopi Kampus',
    district: 'Koridor Universitas',
    x: 395,
    y: 120,
    color: '#8CB8DE',
    icon: 'campus',
    demographics: 'Mahasiswa 72% • Ojol 20% • Pekerja 8%'
  },
  {
    id: 'cabang_cbd',
    isMain: false,
    name: 'Cabang 3: Booth CBD Sudirman',
    district: 'Distrik Perkantoran',
    x: 645,
    y: 150,
    color: '#52B788',
    icon: 'building',
    demographics: 'Pekerja Kantoran 78% • Eksekutif 22%'
  },
  {
    id: 'cabang_cloud',
    isMain: false,
    name: 'Cabang 4: Cloud Kitchen Ojol',
    district: 'Hub Logistik Kota',
    x: 590,
    y: 305,
    color: '#45D19E',
    icon: 'scooter',
    demographics: 'Take-out & Ojol 95% • Volume Masif'
  }
];

export function mountCityMap(canvas, state, selectedId, onSelect) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  let rafId = 0;
  let hoveredId = null;
  let curSelected = selectedId || 'cabang_kampus';
  const startTs = performance.now();

  // Animated city traffic vehicles cruising along main boulevards
  const cars = [];
  for (let i = 0; i < 14; i++) {
    cars.push({
      lane: i % 3,
      t: Math.random(),
      spd: 0.045 + Math.random() * 0.045,
      dir: i % 2 === 0 ? 1 : -1,
      col: i % 3 === 0 ? '#2dc653' : i % 3 === 1 ? '#ffd166' : '#f4f1ea'
    });
  }

  function getPos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height
    };
  }

  function hitTest(mx, my) {
    for (const loc of MAP_LOCATIONS) {
      if (Math.hypot(mx - loc.x, my - loc.y) < 42) return loc.id;
    }
    return null;
  }

  const onMove = (e) => {
    const p = getPos(e);
    hoveredId = hitTest(p.x, p.y);
    canvas.style.cursor = hoveredId ? 'pointer' : 'default';
  };

  const onClick = (e) => {
    const p = getPos(e);
    const hit = hitTest(p.x, p.y);
    if (hit) {
      curSelected = hit;
      onSelect(hit);
    }
  };

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onClick);

  function drawMap(ts) {
    const t = (ts - startTs) / 1000;
    const W = canvas.width;
    const H = canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    // 1. Warm Nostalgic Tropical Urban Base Terrain (Stardew Olive-Moss)
    const bgGrd = ctx.createLinearGradient(0, 0, W, H);
    bgGrd.addColorStop(0, '#2A3F2E');
    bgGrd.addColorStop(0.5, '#243528');
    bgGrd.addColorStop(1, '#1E2A21');
    ctx.fillStyle = bgGrd;
    ctx.fillRect(0, 0, W, H);

    // Crisp topographic grid lines
    ctx.strokeStyle = 'rgba(244, 231, 203, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // 2. Winding Shimmering City River (Kali Nusantara)
    ctx.save();
    ctx.strokeStyle = '#1b4965';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, 355);
    ctx.bezierCurveTo(180, 315, 290, 365, 455, 255);
    ctx.bezierCurveTo(560, 185, 670, 240, 845, 210);
    ctx.stroke();

    ctx.strokeStyle = '#2c7da0';
    ctx.lineWidth = 22;
    ctx.stroke();

    // Animated water ripples
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 20]);
    ctx.lineDashOffset = -t * 18;
    ctx.stroke();
    ctx.restore();

    // 3. Green City Parks & District Zones
    drawDistrictBlock(ctx, 90, 170, 200, 125, 'rgba(230, 169, 56, 0.1)', '#e6a938', 'KAWASAN PECINAN');
    drawDistrictBlock(ctx, 310, 56, 175, 118, 'rgba(78, 168, 222, 0.12)', '#4ea8de', 'ZONA KAMPUS');
    drawDistrictBlock(ctx, 540, 62, 220, 132, 'rgba(69, 209, 158, 0.12)', '#45d19e', 'DISTRIK CBD');
    drawDistrictBlock(ctx, 495, 248, 210, 112, 'rgba(45, 198, 83, 0.12)', '#2dc653', 'HUB LOGISTIK');

    // 4. Main Arterial Roads connecting all 4 Districts
    ctx.save();
    ctx.strokeStyle = '#2d373b';
    ctx.lineWidth = 18;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    // Main east-west boulevard
    ctx.moveTo(40, 235);
    ctx.lineTo(395, 235);
    ctx.lineTo(590, 305);
    ctx.lineTo(790, 305);
    // North branch to Campus & CBD
    ctx.moveTo(195, 235);
    ctx.lineTo(395, 120);
    ctx.lineTo(645, 150);
    ctx.lineTo(590, 305);
    ctx.stroke();

    // Dashed yellow road stripes
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 10]);
    ctx.stroke();
    ctx.restore();

    // 5. Stylized Miniature 3D Pixel Buildings in each District!
    drawMiniShophouse(ctx, 145, 215, '#c84b31', '#e8dcc0');
    drawMiniShophouse(ctx, 235, 210, '#ff499e', '#232436'); // Rival Bryan Cafe across street!
    drawMiniCampus(ctx, 355, 92);
    drawMiniSkyscrapers(ctx, 680, 95);
    drawMiniWarehouse(ctx, 535, 286);

    // 6. Animated Supply / Delivery Vehicles & Ojol Scooters moving on roads!
    for (const car of cars) {
      const p = (car.t + t * car.spd * car.dir + 10) % 1;
      let vx = 0;
      let vy = 0;
      if (car.lane === 0) {
        vx = 50 + p * 720;
        vy = 235 + (vx > 395 ? ((vx - 395) / 195) * 70 : 0);
        if (vx > 590) vy = 305;
      } else if (car.lane === 1) {
        vx = 195 + p * 450;
        vy = vx < 395 ? 235 - ((vx - 195) / 200) * 115 : 120 + ((vx - 395) / 250) * 30;
      } else {
        vx = 645 - p * 55;
        vy = 150 + p * 155;
      }
      ctx.fillStyle = '#2A1A14';
      ctx.fillRect(Math.round(vx) - 3, Math.round(vy) - 3, 7, 7);
      ctx.fillStyle = car.col;
      ctx.fillRect(Math.round(vx) - 2, Math.round(vy) - 2, 5, 5);
    }

    // 7. Connected Supply Lines from Pusat (Cabang 1) to every Opened Branch!
    const ownedIds = new Set((state.branches || []).map((b) => b.id));
    for (const loc of MAP_LOCATIONS) {
      if (!loc.isMain && ownedIds.has(loc.id)) {
        ctx.save();
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -t * 24;
        ctx.beginPath();
        ctx.moveTo(195, 235);
        ctx.lineTo(loc.x, loc.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 8. Interactive Glowing District Pins
    for (const loc of MAP_LOCATIONS) {
      const isOwned = loc.isMain || ownedIds.has(loc.id);
      const isSelected = curSelected === loc.id;
      const isHovered = hoveredId === loc.id;

      // Radar pulse ring on owned or selected nodes
      if (isOwned || isSelected) {
        const pr = (t * 0.9) % 1;
        ctx.strokeStyle = isSelected ? `rgba(255, 209, 102, ${1 - pr})` : `rgba(69, 209, 158, ${(1 - pr) * 0.7})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(loc.x, loc.y, 18 + pr * 24, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Pin Drop Shadow (warm espresso tint)
      ctx.fillStyle = 'rgba(42, 26, 20, 0.46)';
      ctx.beginPath();
      ctx.ellipse(loc.x, loc.y + 18, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pin Frame (Warm Teak Wood & Brass Pixel Emblem — Zero OS Emojis!)
      const r = isSelected || isHovered ? 22 : 18;
      ctx.fillStyle = isOwned ? '#244A39' : '#342218';
      ctx.beginPath();
      ctx.arc(loc.x, loc.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#F5B841' : isOwned ? '#52B788' : '#A86E3E';
      ctx.lineWidth = isSelected ? 3.5 : 2.5;
      ctx.stroke();

      drawPixelUiIcon(ctx, loc.icon, loc.x, loc.y, isSelected ? 22 : 18);

      // Floating Label Badge (Wood & Parchment)
      const ownedRec = (state.branches || []).find((b) => b.id === loc.id);
      const subText = loc.isMain
        ? 'PUSAT AKTIF'
        : ownedRec
          ? (() => {
              const netK = Math.round(getBranchDailyProjection(state, ownedRec).net / 1000);
              return `AKTIF (${netK >= 0 ? '+' : ''}${netK}rb/hr)`;
            })()
          : 'TERSEDIA';

      ctx.font = 'bold 10px "Space Grotesk", sans-serif';
      const labelW = Math.round(Math.max(ctx.measureText(loc.district).width, ctx.measureText(subText).width) + 18);
      const lx = Math.round(loc.x - labelW / 2);
      const ly = Math.round(loc.y + 22);
      ctx.fillStyle = isSelected ? '#4A2B18' : 'rgba(42, 26, 20, 0.92)';
      ctx.fillRect(lx, ly, labelW, 28);
      ctx.strokeStyle = isSelected ? '#F5B841' : isOwned ? '#52B788' : '#7A4A28';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(lx, ly, labelW, 28);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#F4E7CB';
      ctx.fillText(loc.district, loc.x, ly + 12);
      ctx.fillStyle = isOwned ? '#7BE3B3' : '#FAD4A6';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.fillText(subText, loc.x, ly + 23);
    }

    // Map Compass & Legend Tag (Warm Wood Plaque + Pixel Compass Icon)
    ctx.fillStyle = 'rgba(42, 26, 20, 0.92)';
    ctx.fillRect(12, 12, 248, 28);
    ctx.strokeStyle = '#D9A441';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, 248, 28);
    drawPixelUiIcon(ctx, 'compass', 28, 26, 16);
    ctx.fillStyle = '#FAD4A6';
    ctx.font = 'bold 11px "Space Grotesk", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PETA KOTA NUSANTARA — KLIK LOKASI', 42, 30);

    rafId = requestAnimationFrame(drawMap);
  }

  rafId = requestAnimationFrame(drawMap);

  return () => {
    cancelAnimationFrame(rafId);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onClick);
  };
}

function drawDistrictBlock(ctx, x, y, w, h, fill, stroke, label) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(244, 239, 230, 0.35)';
  ctx.font = 'bold 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 10, y + 15);
}

function drawMiniShophouse(ctx, x, y, roofCol, wallCol) {
  ctx.fillStyle = wallCol;
  ctx.fillRect(x, y, 26, 18);
  ctx.fillStyle = roofCol;
  ctx.fillRect(x - 2, y - 6, 30, 8);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x + 5, y + 5, 6, 6);
  ctx.fillRect(x + 15, y + 5, 6, 6);
}

function drawMiniCampus(ctx, x, y) {
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(x, y, 42, 20);
  ctx.fillStyle = '#1d4e89';
  ctx.fillRect(x - 3, y - 6, 48, 8);
  ctx.fillStyle = '#93c5fd';
  for (let i = 0; i < 4; i++) ctx.fillRect(x + 4 + i * 9, y + 6, 5, 8);
}

function drawMiniSkyscrapers(ctx, x, y) {
  for (const [dx, dy, bw, bh, col] of [[0, -18, 18, 48, '#334155'], [20, -28, 22, 58, '#1e293b'], [44, -10, 16, 40, '#475569']]) {
    ctx.fillStyle = col;
    ctx.fillRect(x + dx, y + dy, bw, bh);
    ctx.fillStyle = 'rgba(126, 200, 247, 0.5)';
    for (let wy = y + dy + 5; wy < y + dy + bh - 6; wy += 8) {
      ctx.fillRect(x + dx + 3, wy, bw - 6, 3);
    }
  }
}

function drawMiniWarehouse(ctx, x, y) {
  ctx.fillStyle = '#3f4f47';
  ctx.fillRect(x, y, 38, 20);
  ctx.fillStyle = '#2dc653';
  ctx.fillRect(x - 2, y - 5, 42, 6);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x + 6, y + 8, 10, 12);
  ctx.fillRect(x + 22, y + 8, 10, 12);
}

export function getBranchCatalogDef(id) {
  return BRANCH_CATALOG.find((b) => b.id === id) || null;
}
