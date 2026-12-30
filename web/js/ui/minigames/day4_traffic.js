// HARI 4: EKSPEDISI LOGISTIK SUBUH — Heavily Detailed 3-Layer Pixel-Art Canvas Stage (ASFTU × Stardew)

import { MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import { getArtImage, getMinigameArtImage, getPortraitUrl } from '../../render/pixelArtAtlas.js';
import { drawCustomFullBodySprite } from '../../render/spriteSheetEngine.js';
import {
  createGameFeelEngine,
  createThreeLayerScene,
  drawContactShadow,
  drawDiegeticComboMeter,
  drawMinigamePixelIcon,
  drawOrderedDither,
  drawWarmPixelFrame,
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
const BOARD_X = 24;
const BOARD_Y = 22;
const TILE_W = 98;
const TILE_H = 76;
const TILE_GAP = 3;
const DIORAMA_X = 544;
const DIORAMA_Y = 22;
const DIORAMA_W = 256;
const DIORAMA_H = 386;

const TRAFFIC_LIGHT_RECT = { x: DIORAMA_X + 18, y: DIORAMA_Y + 94, w: 34, h: 82 };

export function runDay4Traffic(root, finish) {
  const cfg = MINIGAME_BALANCE.day4_traffic;
  const maxDuration = cfg.durationSec;
  let timeLeft = maxDuration;
  let ended = false;
  let finishing = false;
  let rafId = 0;
  let finishTimeout = 0;
  let lastTs = 0;
  let elapsed = 0;
  let combo = 0;
  let prevConnectedCount = 1;

  const makeTile = (type, rot, fixed = false, jammed = false) => ({
    type,
    rot,
    fixed,
    jammed,
    flashT: 0
  });

  const gridData = [
    [makeTile('straight', 0, true), makeTile('corner', 0), makeTile('straight', 1), makeTile('block', 0, true), makeTile('corner', 1)],
    [makeTile('corner', 2), makeTile('corner', 1), makeTile('corner', 3), makeTile('straight', 0, false, true), makeTile('straight', 1)],
    [makeTile('block', 0, true), makeTile('straight', 1), makeTile('corner', 2, false, true), makeTile('corner', 0), makeTile('corner', 3)],
    [makeTile('straight', 0), makeTile('corner', 0), makeTile('straight', 0), makeTile('corner', 3), makeTile('corner', 0)],
    [makeTile('corner', 1), makeTile('straight', 0), makeTile('block', 0, true), makeTile('straight', 0), makeTile('straight', 1, true)]
  ];

  gridData[0][0] = { type: 'corner', rot: 0, fixed: true, jammed: false, isStart: true, flashT: 0 };
  gridData[4][4] = { type: 'corner', rot: 2, fixed: true, jammed: false, isEnd: true, flashT: 0 };

  const baseOpen = {
    straight: [0, 1, 0, 1],
    corner: [0, 1, 1, 0],
    tee: [0, 1, 1, 1],
    cross: [1, 1, 1, 1],
    block: [0, 0, 0, 0]
  };

  const solutionPath = [
    [0, 1, 1], [1, 1, 3], [1, 2, 1], [2, 2, 3], [2, 3, 1], [3, 3, 3], [3, 4, 1]
  ];

  // Interactive cursor, parallax, camera zoom, smears & animation actors
  let cursor = { r: 0, c: 1 };
  let mouse = { x: STAGE_W / 2, y: STAGE_H / 2, inside: false };
  let camZoom = 1.0;
  let impactFrameMs = 0;
  let impactAccent = '#52B788';
  let hoverTile = null;
  let hoverTrafficLight = false;
  let solvedRoute = null;
  let solvedAnimP = 0;
  let routePulse = 0;
  let statusText = 'Klik barikade macet lalu putar ubin aspal sampai jalur hijau menyambung ke Kedai Hok Seng!';
  let statusTone = 'normal';
  const tileSmears = []; // { x, y, kind: 'rot'|'break', life, maxLife }
  const shopSteam = [];

  // Ambient street traffic & waving customers slipping into the shop on the right diorama
  const streetCars = [
    { x: DIORAMA_X + 46, y: DIORAMA_Y + 266, col: '#C84B31', hi: '#E8745B', sh: '#872C1A', spd: 26, dir: 1 },
    { x: DIORAMA_X + 188, y: DIORAMA_Y + 292, col: '#2E8B6A', hi: '#52B788', sh: '#1C5943', spd: 22, dir: -1 }
  ];
  const exhaustPuffs = [];
  const happyCustomers = [];

  function spawnWavingCustomer(burst = 1) {
    const shirtPalette = [
      { base: '#4EA8DE', hi: '#8CCDF2', sh: '#2C6F99', spriteId: 'pelanggan_kantor' },
      { base: '#F2A65A', hi: '#FFD199', sh: '#B86E2B', spriteId: 'pelanggan_mahasiswa' },
      { base: '#52B788', hi: '#8BF5CB', sh: '#2C7554', spriteId: 'ojol' },
      { base: '#D94E8A', hi: '#F28BB7', sh: '#942857', spriteId: 'pelanggan_turis' },
      { base: '#E6A938', hi: '#FFE08A', sh: '#A16F1B', spriteId: 'engkong' }
    ];
    for (let i = 0; i < burst; i++) {
      const pal = shirtPalette[(happyCustomers.length + i) % shirtPalette.length];
      happyCustomers.push({
        x: DIORAMA_X + 16 - i * 24,
        y: DIORAMA_Y + 236 + (i % 2) * 8,
        targetX: DIORAMA_X + 186,
        shirt: pal.base,
        shirtHi: pal.hi,
        shirtSh: pal.sh,
        spriteId: pal.spriteId,
        wavePhase: i * 1.4,
        life: 1,
        entered: false
      });
    }
  }

  function getOpenings(tile) {
    if (tile.jammed || tile.type === 'block') return [0, 0, 0, 0];
    const b = baseOpen[tile.type];
    const r = ((tile.rot % 4) + 4) % 4;
    return [b[(4 - r) % 4], b[(5 - r) % 4], b[(6 - r) % 4], b[(7 - r) % 4]];
  }

  function findConnected() {
    const visited = new Set(['0,0']);
    const parent = new Map();
    const queue = [[0, 0]];
    const dirs = [[-1, 0, 0, 2], [0, 1, 1, 3], [1, 0, 2, 0], [0, -1, 3, 1]];
    while (queue.length) {
      const [r, c] = queue.shift();
      const op = getOpenings(gridData[r][c]);
      for (const [dr, dc, outDir, inDir] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= 5 || nc < 0 || nc >= 5) continue;
        const key = `${nr},${nc}`;
        if (visited.has(key)) continue;
        if (op[outDir] && getOpenings(gridData[nr][nc])[inDir]) {
          visited.add(key);
          parent.set(key, `${r},${c}`);
          queue.push([nr, nc]);
        }
      }
    }
    const route = [];
    if (visited.has('4,4')) {
      let cur = '4,4';
      while (cur) {
        const [rr, cc] = cur.split(',').map(Number);
        route.unshift([rr, cc]);
        cur = parent.get(cur);
      }
    }
    return { visited, route };
  }

  function tileRect(r, c) {
    return {
      x: BOARD_X + c * (TILE_W + TILE_GAP),
      y: BOARD_Y + r * (TILE_H + TILE_GAP),
      w: TILE_W,
      h: TILE_H
    };
  }

  function tileCenter(r, c) {
    const tr = tileRect(r, c);
    return { x: tr.x + tr.w / 2, y: tr.y + tr.h / 2 };
  }

  root.innerHTML = `
    <div class="mg-stage-shell mg-pixel-shell" id="mg4-stage">
      <div class="mg-header">
        <div>
          <span class="pixel-badge">MINIGAME HARI 4 • EKSPEDISI LOGISTIK SUBUH</span>
          <h2 style="margin-top:6px;display:flex;align-items:center;gap:8px;">
            ${renderMinigamePixelIcon('pickup', '', 22)} Sambung Gang Tikus Pikap Pasokan!
          </h2>
        </div>
        <div class="mg-timer-box">
          ${renderMinigameComboMeter('mg4-combo')}
          <button id="mg4-hint" class="btn btn-gold" style="padding:5px 10px;font-size:12px;">Bantuan Rute [H]</button>
          <span id="mg4-gps-pill" class="pixel-badge gold">RUTE: 1 PETAK</span>
          <div id="mg4-timer" class="mg-timer">${timeLeft}s</div>
        </div>
      </div>
      ${renderMinigameTimerBar('mg4-tbar', 'cyan')}

      <div class="mg-canvas-frame">
        <canvas id="mg4-canvas" class="mg-canvas mg-stage-canvas" width="${STAGE_W}" height="${STAGE_H}"></canvas>
      </div>

      <div class="mg-stage-footer">
        <img src="${getPortraitUrl('ojol')}" class="mg-res-portrait" style="width:42px;height:42px;" alt="Sopir Pasokan" />
        <div id="mg4-status" class="mg-footer-msg">${statusText}</div>
        <div class="mg-key-hints mono">KLIK / WASD + SPASI • [H] RAMBU</div>
      </div>
    </div>
  `;

  const stageEl = root.querySelector('#mg4-stage');
  const canvas = root.querySelector('#mg4-canvas');
  const timerEl = root.querySelector('#mg4-timer');
  const gpsPill = root.querySelector('#mg4-gps-pill');
  const statusEl = root.querySelector('#mg4-status');
  const hintBtn = root.querySelector('#mg4-hint');

  const scene = createThreeLayerScene(canvas, STAGE_W, STAGE_H, 'dawn');
  const feel = createGameFeelEngine();

  function setStatus(msg, tone = 'normal') {
    statusText = msg;
    statusTone = tone;
    if (!statusEl) return;
    const cls = tone === 'good' ? 'text-good' : tone === 'warn' ? 'text-warn' : tone === 'bad' ? 'text-danger' : '';
    statusEl.innerHTML = cls ? `<strong class="${cls}">${msg}</strong>` : msg;
  }

  function syncHudAndCheckWin(actionCoord = null) {
    const { visited, route } = findConnected();
    const jamsLeft = gridData.flat().filter((t) => t.jammed).length;
    if (gpsPill) {
      gpsPill.textContent = jamsLeft > 0 ? `RUTE: ${visited.size} • MACET: ${jamsLeft}` : `RUTE: ${visited.size} PETAK`;
    }
    if (canvas && canvas.dataset) {
      canvas.dataset.connected = String(visited.size);
      canvas.dataset.jams = String(jamsLeft);
    }

    if (visited.size > prevConnectedCount) {
      const gained = visited.size - prevConnectedCount;
      combo++;
      routePulse = 1;
      updateMinigameComboMeter(root, 'mg4-combo', combo);
      sfx.mgCombo(combo);
      spawnWavingCustomer(1);
      if (actionCoord) {
        const pt = tileCenter(actionCoord[0], actionCoord[1]);
        feel.spawnParticles(pt.x, pt.y, 'good', 12);
        feel.spawnFloatNumber(pt.x, pt.y - 16, `JALUR +${gained}!`, '#8BF5CB', { size: 14 });
      }
    }
    prevConnectedCount = visited.size;

    if (visited.has('4,4') && !finishing && !ended) {
      finishing = true;
      solvedRoute = route;
      solvedAnimP = 0;
      clearInterval(timerInterval);
      sfx.mgSuccess(2);
      sfx.mgWhoosh(1);
      feel.triggerHitstop(70);
      feel.triggerDirectionalShake(0, 5, 0.22);
      impactFrameMs = 70;
      impactAccent = '#52B788';
      spawnWavingCustomer(3);
      const goalPt = tileCenter(4, 4);
      feel.spawnParticles(goalPt.x, goalPt.y, 'spark', 22);
      feel.spawnFloatNumber(goalPt.x, goalPt.y - 20, 'JALUR LANCAR!', '#FFF1C9', { size: 16 });
      setStatus('LAMPU HIJAU! Pikap pasokan meluncur mulus & pelanggan menyelinap masuk kedai!', 'good');
      showMinigameOutcomeBanner(stageEl, true, 'RUTE LOGISTIK TERSAMBUNG!', 'Pikap bahan segar tiba 100% tepat waktu!');
      finishTimeout = setTimeout(() => endGame(true), 960);
    }
  }

  function actOnTile(r, c) {
    if (ended || finishing) return;
    if (r < 0 || r >= 5 || c < 0 || c >= 5) return;
    cursor = { r, c };
    const tile = gridData[r][c];
    const pt = tileCenter(r, c);

    if (tile.fixed) {
      combo = 0;
      updateMinigameComboMeter(root, 'mg4-combo', combo);
      sfx.mgBuzz();
      feel.triggerDirectionalShake(6, 0, 0.16);
      feel.triggerSquash(`tile_${r}_${c}`, 0.9, 1.1, 0.18);
      feel.spawnParticles(pt.x, pt.y, 'dust', 7);
      feel.spawnFloatNumber(pt.x, pt.y - 12, tile.type === 'block' ? 'RUKO!' : 'TERKUNCI', '#FFB0B0', { size: 12 });
      setStatus('Petak ruko atau titik start/tujuan tidak bisa diputar!', 'bad');
      return;
    }

    if (tile.jammed) {
      const performClear = () => {
        if (ended || finishing || !tile.jammed) return;
        tile.jammed = false;
        tile.flashT = 0.35;
        combo++;
        updateMinigameComboMeter(root, 'mg4-combo', combo);
        sfx.hit();
        sfx.mgWhoosh(1);
        sfx.mgCombo(combo);
        feel.triggerHitstop(60);
        feel.triggerDirectionalShake(7, -3, 0.2);
        feel.triggerSquash(`tile_${r}_${c}`, 1.24, 0.78, 0.24);
        impactFrameMs = 55;
        impactAccent = '#FFD166';
        tileSmears.push({ x: pt.x, y: pt.y, kind: 'break', life: 0.22, maxLife: 0.22 });
        feel.spawnParticles(pt.x, pt.y, 'spark', 14);
        feel.spawnParticles(pt.x, pt.y, 'dust', 10);
        feel.spawnFloatNumber(pt.x, pt.y - 14, 'MACET BERSIH!', '#FAD4A6', { size: 14 });
        spawnMinigameFloatPop(stageEl, 'MACET BERSIH!', 'good');
        setStatus('Barikade macet dibubarkan! Putar ubin aspal untuk menyambung rute hijau!', 'good');
        syncHudAndCheckWin([r, c]);
      };
      // Brief anticipation recoil before jam breaks open
      feel.triggerSquash(`tile_${r}_${c}`, 0.88, 1.14, 0.14);
      feel.scheduleAnticipation(45, performClear);
      // Allow synchronous completion if tests call without advancing RAF
      if (typeof window === 'undefined' || !window.requestAnimationFrame) performClear();
      return;
    }

    tile.rot = (tile.rot + 1) % 4;
    tile.flashT = 0.25;
    sfx.click();
    feel.triggerSquash(`tile_${r}_${c}`, 1.14, 0.88, 0.18);
    tileSmears.push({ x: pt.x, y: pt.y, kind: 'rot', life: 0.18, maxLife: 0.18 });
    feel.spawnParticles(pt.x, pt.y, 'dust', 5);
    setStatus('Ubin jalan diputar 90° — arahkan jalur hijau menuju Kedai Hok Seng!', 'normal');
    syncHudAndCheckWin([r, c]);
  }

  function applyHintStep() {
    if (ended || finishing) return;
    for (const [r, c, targetRot] of solutionPath) {
      const tile = gridData[r][c];
      const pt = tileCenter(r, c);
      cursor = { r, c };
      if (tile.jammed) {
        tile.jammed = false;
        tile.flashT = 0.4;
        sfx.hit();
        sfx.mgWhoosh(1);
        feel.triggerHitstop(55);
        feel.triggerDirectionalShake(6, -2, 0.18);
        feel.triggerSquash(`tile_${r}_${c}`, 1.22, 0.8, 0.22);
        impactFrameMs = 50;
        impactAccent = '#FFD166';
        tileSmears.push({ x: pt.x, y: pt.y, kind: 'break', life: 0.22, maxLife: 0.22 });
        feel.spawnParticles(pt.x, pt.y, 'spark', 12);
        feel.spawnFloatNumber(pt.x, pt.y - 14, 'RAMBU BUKA!', '#FAD4A6', { size: 13 });
        triggerStageShake(stageEl, 'soft');
        spawnMinigameFloatPop(stageEl, 'MACET BERSIH!', 'good');
        setStatus('Rambu bantu menyingkirkan 1 barikade macet!', 'warn');
        syncHudAndCheckWin([r, c]);
        return;
      }
      if (tile.rot !== targetRot) {
        tile.rot = targetRot;
        tile.flashT = 0.35;
        sfx.click();
        feel.triggerSquash(`tile_${r}_${c}`, 1.16, 0.86, 0.18);
        tileSmears.push({ x: pt.x, y: pt.y, kind: 'rot', life: 0.18, maxLife: 0.18 });
        feel.spawnParticles(pt.x, pt.y, 'good', 8);
        feel.spawnFloatNumber(pt.x, pt.y - 14, 'ARAH PAS!', '#8BF5CB', { size: 13 });
        setStatus('1 ubin aspal diputar otomatis sesuai rute terbaik!', 'warn');
        syncHudAndCheckWin([r, c]);
        return;
      }
    }
  }

  hintBtn.onclick = applyHintStep;

  // Pointer & keyboard handlers mapped to logical 820x430 space
  function getLogicalPoint(e) {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * STAGE_W,
      y: ((e.clientY - rect.top) / rect.height) * STAGE_H
    };
  }

  function findTileAt(mx, my) {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const tr = tileRect(r, c);
        if (mx >= tr.x && mx <= tr.x + tr.w && my >= tr.y && my <= tr.y + tr.h) {
          return { r, c };
        }
      }
    }
    return null;
  }

  function isInsideRect(mx, my, rect) {
    return mx >= rect.x && mx <= rect.x + rect.w && my >= rect.y && my <= rect.y + rect.h;
  }

  if (canvas) {
    canvas.onpointermove = (e) => {
      const pt = getLogicalPoint(e);
      if (!pt) return;
      mouse = { x: pt.x, y: pt.y, inside: true };
      hoverTile = findTileAt(pt.x, pt.y);
      hoverTrafficLight = isInsideRect(pt.x, pt.y, TRAFFIC_LIGHT_RECT);
      if (hoverTile) cursor = { ...hoverTile };
    };
    canvas.onpointerleave = () => {
      mouse.inside = false;
      hoverTile = null;
      hoverTrafficLight = false;
    };
    canvas.onpointerdown = (e) => {
      if (ended || finishing) return;
      const pt = getLogicalPoint(e);
      if (!pt) return;
      if (isInsideRect(pt.x, pt.y, TRAFFIC_LIGHT_RECT)) {
        applyHintStep();
        return;
      }
      const hit = findTileAt(pt.x, pt.y);
      if (hit) actOnTile(hit.r, hit.c);
    };
  }

  const onKeyDown = (e) => {
    if (ended || finishing) return;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      cursor.c = (cursor.c + 1) % 5;
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      cursor.c = (cursor.c + 4) % 5;
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      cursor.r = (cursor.r + 1) % 5;
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      cursor.r = (cursor.r + 4) % 5;
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      actOnTile(cursor.r, cursor.c);
    } else if (e.key === 'h' || e.key === 'H') {
      e.preventDefault();
      applyHintStep();
    }
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKeyDown);
  }

  function triggerTimeoutLoss() {
    if (ended || finishing) return;
    finishing = true;
    clearInterval(timerInterval);
    sfx.mgBuzz();
    feel.triggerDirectionalShake(10, 4, 0.3);
    triggerStageShake(stageEl, 'hard');
    showMinigameOutcomeBanner(stageEl, false, 'WAKTU HABIS!', 'Pikap pasokan terjebak macet subuh!');
    finishTimeout = setTimeout(() => endGame(false), 620);
  }

  // Expose deterministic test/debug action hook on canvas element (no impact on gameplay)
  if (canvas) {
    canvas._day4ActOnTile = actOnTile;
    canvas._day4GridData = gridData;
    canvas._day4Expire = () => {
      timeLeft = 0;
      triggerTimeoutLoss();
    };
  }

  // ============================================================
  // PIXEL-ART SPRITE & SCENE DRAWING FUNCTIONS (WARM #2A1A14 OUTLINE)
  // ============================================================

  function drawShophouseBlock(ctx, x, y, w, h, seed) {
    // Contact shadow
    ctx.fillStyle = WARM_OUTLINE.shadowWarm;
    ctx.fillRect(x + 5, y + 7, w - 6, h - 6);
    // Warm Peranakan shophouse body (3-tone plaster + under-eave shadow + rim highlight)
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(x + 4, y + 6, w - 8, h - 10);
    ctx.fillStyle = seed % 2 === 0 ? '#E8D5AE' : '#DFC79D';
    ctx.fillRect(x + 6, y + 26, w - 12, h - 32);
    ctx.fillStyle = seed % 2 === 0 ? '#CFB689' : '#C3A87A';
    ctx.fillRect(x + 6, y + 26, w - 12, 6); // Eave shadow
    ctx.fillStyle = '#FFF4D6';
    ctx.fillRect(x + 6, y + 32, 3, h - 38); // Dawn rim highlight
    // Terracotta pitched roof tiles (3-tone)
    ctx.fillStyle = '#9E3A26';
    ctx.fillRect(x + 6, y + 8, w - 12, 18);
    ctx.fillStyle = '#D46648';
    ctx.fillRect(x + 8, y + 10, w - 16, 5);
    ctx.fillStyle = '#F0906C';
    ctx.fillRect(x + 8, y + 10, w - 16, 2);
    ctx.fillStyle = '#6E2417';
    for (let rx = x + 12; rx < x + w - 12; rx += 10) {
      ctx.fillRect(rx, y + 14, 2, 12);
    }
    // Warm glowing upper windows + specular glint + jade shutters
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(x + 14, y + 32, 18, 16);
    ctx.fillRect(x + w - 32, y + 32, 18, 16);
    ctx.fillStyle = '#FFCA5C';
    ctx.fillRect(x + 16, y + 34, 14, 12);
    ctx.fillRect(x + w - 30, y + 34, 14, 12);
    ctx.fillStyle = '#FFF9DC';
    ctx.fillRect(x + 17, y + 35, 5, 4);
    ctx.fillRect(x + w - 29, y + 35, 5, 4);
    ctx.fillStyle = '#2E7D63';
    ctx.fillRect(x + 12, y + 32, 3, 16);
    ctx.fillRect(x + 31, y + 32, 3, 16);
    ctx.fillRect(x + w - 34, y + 32, 3, 16);
    ctx.fillRect(x + w - 15, y + 32, 3, 16);
    // Doorway & striped kopitiam lintel
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(x + snapPx(w / 2) - 8, y + 48, 16, h - 54);
    ctx.fillStyle = '#8C5835';
    ctx.fillRect(x + snapPx(w / 2) - 6, y + 50, 4, h - 58);
    ctx.fillStyle = '#D9A441';
    ctx.fillRect(x + 16, y + 24, w - 32, 4);
  }

  function drawJamBarricade(ctx, x, y, w, h, t) {
    const blink = Math.sin(t * 9) > 0;
    const cx = snapPx(x + w / 2);
    const cy = snapPx(y + h / 2);
    drawContactShadow(ctx, cx, cy + 18, 34, 8, 'dawn');

    // Stuck retro minivan / angkot 3-tone pixel sprite
    const vx = cx - 26;
    const vy = cy - 18 + (blink ? 0 : 1);
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(vx - 2, vy - 2, 54, 26);
    // Side mirrors
    ctx.fillRect(vx - 5, vy + 8, 4, 5);
    ctx.fillRect(vx + 51, vy + 8, 4, 5);
    // 3-tone chassis (highlight roof, mid crimson, deep lower shadow)
    ctx.fillStyle = '#C93B3B';
    ctx.fillRect(vx, vy, 50, 22);
    ctx.fillStyle = '#EB7060';
    ctx.fillRect(vx + 2, vy + 1, 46, 5);
    ctx.fillStyle = '#8E2323';
    ctx.fillRect(vx, vy + 16, 50, 6);
    // Windshield with diagonal specular reflection
    ctx.fillStyle = '#5FA3C8';
    ctx.fillRect(vx + 8, vy + 6, 14, 7);
    ctx.fillRect(vx + 26, vy + 6, 16, 7);
    ctx.fillStyle = '#C7ECFF';
    ctx.fillRect(vx + 9, vy + 7, 5, 3);
    ctx.fillRect(vx + 27, vy + 7, 6, 3);
    // Front grille & bumper
    ctx.fillStyle = '#D9A441';
    ctx.fillRect(vx + 16, vy + 15, 18, 3);
    // Wheels + hubcaps
    ctx.fillStyle = '#2A1A14';
    ctx.fillRect(vx + 6, vy + 20, 10, 6);
    ctx.fillRect(vx + 34, vy + 20, 10, 6);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(vx + 9, vy + 22, 4, 2);
    ctx.fillRect(vx + 37, vy + 22, 4, 2);
    // Blinking amber hazard lights + glow
    ctx.fillStyle = blink ? '#FFD166' : '#7A4A28';
    ctx.fillRect(vx, vy + 14, 5, 4);
    ctx.fillRect(vx + 45, vy + 14, 5, 4);

    // Striped red-cream road barricade bar + miniature traffic cones
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(x + 8, y + h - 22, w - 16, 12);
    for (let sx = x + 10, i = 0; sx < x + w - 12; sx += 10, i++) {
      ctx.fillStyle = i % 2 === 0 ? '#D9433B' : '#FFF1C9';
      ctx.fillRect(sx, y + h - 20, Math.min(10, x + w - 10 - sx), 8);
    }
    ctx.fillStyle = '#F28B30';
    ctx.fillRect(x + 12, y + h - 26, 6, 6);
    ctx.fillRect(x + w - 18, y + h - 26, 6, 6);
    ctx.fillStyle = '#FFF9EB';
    ctx.fillRect(x + 13, y + h - 24, 4, 2);
    ctx.fillRect(x + w - 17, y + h - 24, 4, 2);

    // Crisp action badge
    ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillText('MACET • KLIK', cx + 1, y + 14);
    ctx.fillStyle = blink ? '#FFD166' : '#FF9C9C';
    ctx.fillText('MACET • KLIK', cx, y + 13);
  }

  function drawPickupPixel(ctx, cx, cy, t, facingRight = true, moving = false) {
    const bob = moving ? Math.round(Math.sin(t * 22) * 1.5) : Math.round(Math.sin(t * 9) * 0.8);
    const ix = snapPx(cx);
    const iy = snapPx(cy + bob);
    drawContactShadow(ctx, ix, snapPx(cy + 14), 22, 6, 'dawn');

    ctx.save();
    ctx.translate(ix, iy);
    if (!facingRight) ctx.scale(-1, 1);

    // Warm headlight beam cone (screen blend)
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const beam = ctx.createLinearGradient(20, 0, 62, 0);
    beam.addColorStop(0, 'rgba(255, 224, 130, 0.52)');
    beam.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(62, -14);
    ctx.lineTo(62, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Coffee sacks & ice chest in wooden cargo bed
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(-24, -15, 24, 12);
    ctx.fillStyle = '#C89B63';
    ctx.fillRect(-22, -13, 10, 9);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(-11, -12, 9, 8);

    // Truck body (emerald jade cargo + golden cab)
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(-25, -6, 48, 18);
    ctx.fillStyle = '#2E8B6A';
    ctx.fillRect(-23, -4, 24, 14);
    ctx.fillStyle = '#F5B841';
    ctx.fillRect(1, -10, 20, 20);
    ctx.fillStyle = '#FFF1C9';
    ctx.fillRect(2, -8, 16, 3);
    // Cab window
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(8, -5, 10, 7);
    // Headlight & wheels
    ctx.fillStyle = '#FFF9C4';
    ctx.fillRect(19, 2, 3, 4);
    ctx.fillStyle = '#2A1A14';
    ctx.fillRect(-17, 10, 9, 6);
    ctx.fillRect(7, 10, 9, 6);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-14, 12, 3, 2);
    ctx.fillRect(10, 12, 3, 2);

    ctx.restore();
  }

  function drawKopitiamGoalBadge(ctx, cx, cy, t) {
    const ix = snapPx(cx);
    const iy = snapPx(cy);
    drawContactShadow(ctx, ix, iy + 16, 24, 6, 'dawn');
    // Mini Hok Seng storefront icon
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(ix - 22, iy - 18, 44, 34);
    ctx.fillStyle = '#F4E7CB';
    ctx.fillRect(ix - 20, iy - 4, 40, 18);
    // Striped emerald & brass awning
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#246E54' : '#F5B841';
      ctx.fillRect(ix - 20 + i * 8, iy - 16, 8, 12);
    }
    // Glowing doorway
    const glow = 0.75 + Math.sin(t * 4) * 0.2;
    ctx.fillStyle = `rgba(255, 202, 92, ${glow.toFixed(2)})`;
    ctx.fillRect(ix - 8, iy, 16, 14);
    ctx.fillStyle = '#FFF1C9';
    ctx.font = '800 9.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('KEDAI', ix, iy - 20);
  }

  function drawRoadTileOnCanvas(ctx, r, c, tile, isConn, t) {
    const tr = tileRect(r, c);
    const sq = feel.sampleSquash(`tile_${r}_${c}`);
    const cx = tr.x + tr.w / 2;
    const cy = tr.y + tr.h / 2;

    ctx.save();
    ctx.translate(snapPx(cx), snapPx(cy));
    ctx.scale(sq.sx, sq.sy);
    ctx.translate(-snapPx(tr.w / 2), -snapPx(tr.h / 2));

    const w = tr.w;
    const h = tr.h;

    // Stone sidewalk tile surround
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = isConn ? '#2A4A3B' : '#3C3238';
    ctx.fillRect(2, 2, w - 4, h - 4);
    // Sidewalk brick highlight
    ctx.fillStyle = isConn ? '#3F6F58' : '#53464E';
    ctx.fillRect(3, 3, w - 6, 3);

    if (tile.type === 'block') {
      drawShophouseBlock(ctx, 0, 0, w, h, r * 5 + c);
    } else if (tile.jammed) {
      drawJamBarricade(ctx, 0, 0, w, h, t);
    } else {
      const op = getOpenings(tile);
      const curbCol = isConn ? '#52B788' : '#7A6A62';
      const roadCol = isConn ? '#1D3B2E' : '#2C2532';
      const dashCol = isConn ? '#8BF5CB' : '#F2C15A';
      const mx = snapPx(w / 2);
      const my = snapPx(h / 2);
      const roadW = 30;
      const curbW = 36;

      // Draw connected road arms in crisp integer rectangles (no fuzzy anti-aliased strokes)
      const drawArm = (dir, thick, col) => {
        ctx.fillStyle = col;
        const half = snapPx(thick / 2);
        if (dir === 0) ctx.fillRect(mx - half, 2, thick, my - 2);
        if (dir === 1) ctx.fillRect(mx, my - half, w - 2 - mx, thick);
        if (dir === 2) ctx.fillRect(mx - half, my, thick, h - 2 - my);
        if (dir === 3) ctx.fillRect(2, my - half, mx - 2, thick);
      };

      // Curbs
      for (let d = 0; d < 4; d++) if (op[d]) drawArm(d, curbW, curbCol);
      ctx.fillStyle = curbCol;
      ctx.fillRect(mx - 18, my - 18, 36, 36);

      // Asphalt surface + subtle pixel grain texture
      for (let d = 0; d < 4; d++) if (op[d]) drawArm(d, roadW, roadCol);
      ctx.fillStyle = roadCol;
      ctx.fillRect(mx - 15, my - 15, 30, 30);
      // 3-tone curb top-edge rim highlight & asphalt dither specks
      ctx.fillStyle = isConn ? '#8BF5CB' : '#A69083';
      ctx.fillRect(mx - 18, my - 18, 36, 2);
      ctx.fillStyle = isConn ? 'rgba(139, 245, 203, 0.28)' : 'rgba(245, 184, 65, 0.2)';
      ctx.fillRect(mx - 10, my - 7, 8, 2);
      ctx.fillRect(mx + 3, my + 5, 7, 2);
      ctx.fillStyle = 'rgba(42, 26, 20, 0.35)';
      ctx.fillRect(mx - 11, my + 8, 4, 2);
      ctx.fillRect(mx + 7, my - 9, 4, 2);

      // Center lane dashes (animated marching emerald glow when connected!)
      ctx.fillStyle = dashCol;
      const pulseOff = isConn ? snapPx(((t * 18) % 8)) : 0;
      if (op[0]) {
        ctx.fillRect(mx - 2, 6 + (pulseOff % 4), 4, 8);
        ctx.fillRect(mx - 2, 20 + (pulseOff % 4), 4, 8);
      }
      if (op[2]) {
        ctx.fillRect(mx - 2, my + 4 + (pulseOff % 4), 4, 8);
        ctx.fillRect(mx - 2, my + 18 + (pulseOff % 4), 4, 8);
      }
      if (op[3]) {
        ctx.fillRect(6 + (pulseOff % 4), my - 2, 10, 4);
        ctx.fillRect(24 + (pulseOff % 4), my - 2, 10, 4);
      }
      if (op[1]) {
        ctx.fillRect(mx + 6 + (pulseOff % 4), my - 2, 10, 4);
        ctx.fillRect(mx + 24 + (pulseOff % 4), my - 2, 10, 4);
      }
      ctx.fillRect(mx - 3, my - 3, 6, 6);

      // Start Pickup or Goal Kopitiam sprite
      if (tile.isStart && !solvedRoute) {
        drawPickupPixel(ctx, mx, my - 2, t, true, false);
      } else if (tile.isEnd) {
        drawKopitiamGoalBadge(ctx, mx, my - 1, t);
      }
    }

    // Tile flash on recent action
    if (tile.flashT > 0) {
      ctx.fillStyle = `rgba(255, 241, 201, ${(tile.flashT * 0.65).toFixed(2)})`;
      ctx.fillRect(2, 2, w - 4, h - 4);
    }

    // Brass hover / keyboard selection reticle
    const isFocused = (hoverTile && hoverTile.r === r && hoverTile.c === c) || (cursor.r === r && cursor.c === c);
    if (isFocused && !finishing) {
      ctx.strokeStyle = tile.fixed ? '#F29494' : '#FFD166';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Corner pixel ticks
      ctx.fillStyle = '#FFF1C9';
      ctx.fillRect(1, 1, 7, 3); ctx.fillRect(1, 1, 3, 7);
      ctx.fillRect(w - 8, 1, 7, 3); ctx.fillRect(w - 4, 1, 3, 7);
      ctx.fillRect(1, h - 4, 7, 3); ctx.fillRect(1, h - 8, 3, 7);
      ctx.fillRect(w - 8, h - 4, 7, 3); ctx.fillRect(w - 4, h - 8, 3, 7);
    }

    ctx.restore();
  }

  function drawStreetDiorama(ctx, connCount, jamsLeft, t) {
    const x = DIORAMA_X;
    const y = DIORAMA_Y;
    const w = DIORAMA_W;
    const h = DIORAMA_H;

    drawWarmPixelFrame(ctx, x, y, w, h, { fill: '#221C2A', border: WARM_OUTLINE.woodFrame, bevel: WARM_OUTLINE.brass });

    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 4, y + 4, w - 8, h - 8);
    ctx.clip();

    // 1. Dawn sky gradient + ordered dither band
    const skyH = 148;
    const sky = ctx.createLinearGradient(0, y + 4, 0, y + skyH);
    sky.addColorStop(0, '#2B3E63');
    sky.addColorStop(0.55, '#6E7DA2');
    sky.addColorStop(1, '#E89B6C');
    ctx.fillStyle = sky;
    ctx.fillRect(x + 4, y + 4, w - 8, skyH);
    drawOrderedDither(ctx, x + 4, y + 72, w - 8, 22, '#FAD4A6', 0.22, 2);

    // Distant Pecinan rooftops silhouette
    ctx.fillStyle = '#2A2538';
    ctx.fillRect(x + 4, y + 98, 66, 52);
    ctx.fillRect(x + 70, y + 84, 54, 66);
    ctx.fillRect(x + 124, y + 104, 128, 46);

    // 2. Kopitiam Hok Seng Right-Side Storefront
    const shopX = x + 114;
    const shopY = y + 96;
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(shopX - 2, shopY - 2, 134, 152);
    ctx.fillStyle = '#EBD9B7';
    ctx.fillRect(shopX, shopY + 26, 130, 122);
    // Terracotta roof + awning
    ctx.fillStyle = '#B84A32';
    ctx.fillRect(shopX - 4, shopY, 138, 26);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#246E54' : '#F5B841';
      ctx.fillRect(shopX + 2 + i * 16, shopY + 56, 16, 14);
    }
    // Glowing shop interior windows & open doorway
    ctx.fillStyle = '#FFCA5C';
    ctx.fillRect(shopX + 12, shopY + 78, 38, 34);
    ctx.fillRect(shopX + 62, shopY + 78, 42, 68);
    ctx.fillStyle = '#FFF1C9';
    ctx.fillRect(shopX + 16, shopY + 82, 10, 12);
    // Heritage wooden signboard
    ctx.fillStyle = '#4A2B18';
    ctx.fillRect(shopX + 12, shopY + 32, 106, 18);
    ctx.strokeStyle = '#D9A441';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(shopX + 12, shopY + 32, 106, 18);
    ctx.fillStyle = '#FFF1C9';
    ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('KEDAI HOK SENG', shopX + 65, shopY + 45);

    // Hanging warm yellow lanterns + rising coffee steam from shop window
    for (const lx of [shopX + 18, shopX + 66, shopX + 112]) {
      ctx.fillStyle = '#C93B3B';
      ctx.fillRect(lx - 4, shopY + 70, 8, 10);
      ctx.fillStyle = '#FFCA5C';
      ctx.fillRect(lx - 3, shopY + 72, 6, 6);
    }
    for (const sp of shopSteam) {
      ctx.fillStyle = `rgba(255, 244, 218, ${(sp.life * 0.45).toFixed(2)})`;
      const sz = snapPx(2 + (1 - sp.life) * 4);
      ctx.fillRect(snapPx(sp.x), snapPx(sp.y), sz, sz);
    }

    // 3. Wet sidewalk & street asphalt with shop lantern reflections
    ctx.fillStyle = '#53464E';
    ctx.fillRect(x + 4, y + 226, w - 8, 26);
    drawWetAsphaltTexture(ctx, x + 4, y + 252, w - 8, 72);

    // Shimmering lantern reflections in wet puddle
    const shimmer = snapPx(Math.sin(t * 5) * 3);
    ctx.fillStyle = 'rgba(255, 202, 92, 0.36)';
    ctx.fillRect(shopX + 14 + shimmer, y + 266, 36, 4);
    ctx.fillRect(shopX + 60 - shimmer, y + 278, 44, 5);
    ctx.fillRect(shopX + 26 + shimmer, y + 294, 28, 3);

    // 4. Interactive Pixel Traffic Light (click = Hint!)
    const tl = TRAFFIC_LIGHT_RECT;
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(tl.x + 14, tl.y + 62, 6, 86);
    ctx.fillStyle = '#53464E';
    ctx.fillRect(tl.x + 15, tl.y + 62, 4, 86);
    drawWarmPixelFrame(ctx, tl.x, tl.y, tl.w, 64, {
      fill: '#231A22',
      bevel: hoverTrafficLight ? '#FFD166' : WARM_OUTLINE.woodHi,
      shadow: false
    });
    const isGreen = Boolean(solvedRoute) || (jamsLeft === 0 && connCount >= 7);
    const isAmber = !isGreen && (jamsLeft === 0 || connCount >= 4);
    const isRed = !isGreen && !isAmber;

    const drawLamp = (ly, on, col) => {
      ctx.fillStyle = on ? col : '#382B32';
      ctx.fillRect(tl.x + 10, ly, 14, 14);
      if (on) {
        ctx.fillStyle = '#FFF9E4';
        ctx.fillRect(tl.x + 12, ly + 2, 4, 4);
      }
    };
    drawLamp(tl.y + 7, isRed, '#E85D5D');
    drawLamp(tl.y + 25, isAmber, '#F5B841');
    drawLamp(tl.y + 43, isGreen, '#52B788');

    ctx.fillStyle = hoverTrafficLight ? '#FFD166' : '#E2D2B8';
    ctx.font = '800 9.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RAMBU', tl.x + 17, tl.y - 6);

    // 5. Passing 3-tone vehicles with roofs, wheels, headlights & exhaust
    for (const car of streetCars) {
      const cx = snapPx(car.x);
      const cy = snapPx(car.y);
      drawContactShadow(ctx, cx, cy + 11, 20, 4, 'dawn');
      // 3-tone chassis & cabin roof
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(cx - 18, cy - 10, 36, 18);
      ctx.fillStyle = car.col;
      ctx.fillRect(cx - 16, cy - 6, 32, 12);
      ctx.fillStyle = car.hi;
      ctx.fillRect(cx - 11, cy - 9, 22, 5);
      ctx.fillStyle = car.sh;
      ctx.fillRect(cx - 16, cy + 2, 32, 4);
      // Windshield + glare
      ctx.fillStyle = '#89CBEB';
      ctx.fillRect(cx - 8, cy - 7, 16, 5);
      ctx.fillStyle = '#E0F6FF';
      ctx.fillRect(cx - 6, cy - 6, 5, 2);
      // Wheels + hubcaps
      ctx.fillStyle = '#2A1A14';
      ctx.fillRect(cx - 13, cy + 5, 7, 5);
      ctx.fillRect(cx + 6, cy + 5, 7, 5);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(cx - 11, cy + 7, 3, 2);
      ctx.fillRect(cx + 8, cy + 7, 3, 2);
      // Headlight & tail light
      ctx.fillStyle = '#FFF9C4';
      ctx.fillRect(car.dir > 0 ? cx + 14 : cx - 17, cy - 2, 3, 4);
      ctx.fillStyle = '#E85D5D';
      ctx.fillRect(car.dir > 0 ? cx - 17 : cx + 14, cy - 2, 3, 4);
      // Headlight beam cone
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = 'rgba(255, 224, 130, 0.34)';
      const hx = car.dir > 0 ? cx + 16 : cx - 46;
      ctx.fillRect(hx, cy - 5, 30, 11);
      ctx.restore();
    }

    // Exhaust smoke puffs
    for (const puff of exhaustPuffs) {
      ctx.fillStyle = `rgba(220, 214, 206, ${(puff.life * 0.55).toFixed(2)})`;
      const sz = snapPx(3 + (1 - puff.life) * 5);
      ctx.fillRect(snapPx(puff.x), snapPx(puff.y), sz, sz);
    }

    // 6. Happy customers slipping into the shop while waving (preferring manifest sprite sheets!)
    for (const cust of happyCustomers) {
      const cx = snapPx(cust.x);
      const cy = snapPx(cust.y);
      const stepBob = Math.floor(t * 8 + cust.wavePhase) % 2 === 0 ? 0 : 2;
      drawContactShadow(ctx, cx, cy + 12, 9, 3, 'dawn');
      const drewSprite = drawCustomFullBodySprite(ctx, cust.spriteId, cx, cy + 12, {
        state: 'walk',
        walkPhase: t * 8 + cust.wavePhase,
        targetHeight: 28,
        flipX: false
      });
      if (!drewSprite) {
        // 3-tone chibi customer with warm espresso outline
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(cx - 6, cy - 16 - stepBob, 12, 26);
        ctx.fillStyle = '#F2C6A0';
        ctx.fillRect(cx - 4, cy - 14 - stepBob, 8, 8);
        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(cx - 4, cy - 15 - stepBob, 8, 3);
        ctx.fillStyle = cust.shirt;
        ctx.fillRect(cx - 4, cy - 6 - stepBob, 8, 10);
        ctx.fillStyle = cust.shirtHi;
        ctx.fillRect(cx - 4, cy - 6 - stepBob, 3, 10);
        ctx.fillStyle = cust.shirtSh;
        ctx.fillRect(cx + 2, cy - 6 - stepBob, 2, 10);
        // Waving arm raised cheerfully!
        const waveY = snapPx(Math.sin(t * 16 + cust.wavePhase) * 3);
        ctx.fillStyle = '#F2C6A0';
        ctx.fillRect(cx + 5, cy - 12 - stepBob + waveY, 4, 6);
      }
      // Tiny cheerful sparkle
      if (Math.sin(t * 8 + cust.wavePhase) > 0.2) {
        drawMinigamePixelIcon(ctx, 'star', cx + 10, cy - 20 - stepBob, 10);
      }
    }

    // 7. Bottom Diorama Status Plaque
    drawWarmPixelFrame(ctx, x + 10, y + 328, w - 20, 48, {
      fill: '#2C1E16',
      bevel: isGreen ? '#52B788' : '#D9A441',
      shadow: false
    });
    ctx.fillStyle = isGreen ? '#8BF5CB' : '#FAD4A6';
    ctx.font = '800 11.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      isGreen ? 'STATUS: JALAN LANCAR!' : jamsLeft > 0 ? `MACET TERSISA: ${jamsLeft}` : 'SAMBUNG JALUR HIJAU',
      x + 22,
      y + 349
    );
    ctx.fillStyle = '#E2D2B8';
    ctx.font = '700 11px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText(`Terhubung: ${connCount} petak • Klik Rambu = Bantu`, x + 22, y + 366);

    ctx.restore();
  }

  function drawForegroundPowerLines(ctx, W, H, t) {
    const px = ((mouse.x / W) - 0.5) * -14;
    const py = ((mouse.y / H) - 0.5) * -6;
    const fgOpt = getMinigameArtImage('day4_traffic', 'fg') || getArtImage('mg_fg_day4_wires_poles');
    if (fgOpt) {
      ctx.drawImage(fgOpt, snapPx(px), snapPx(py), W, H);
      return;
    }
    const sway = Math.sin(t * 1.4) * 2;
    ctx.save();
    ctx.translate(snapPx(px), snapPx(py));
    // Foreground wooden utility pole silhouette on far left & right edges
    ctx.fillStyle = 'rgba(28, 18, 24, 0.85)';
    ctx.fillRect(0, -6, 11, H + 12);
    ctx.fillRect(-4, 32, 26, 5);
    ctx.fillRect(W - 11, -6, 11, H + 12);
    ctx.fillRect(W - 24, 42, 26, 5);

    // Classic Indonesian overhead electrical cables curving gently across dawn sky
    ctx.strokeStyle = 'rgba(30, 20, 26, 0.72)';
    ctx.lineWidth = 2;
    for (const [y1, y2, sag] of [[18, 28, 22], [32, 44, 30]]) {
      ctx.beginPath();
      ctx.moveTo(6, y1);
      ctx.quadraticCurveTo(W * 0.5, (y1 + y2) / 2 + sag + sway, W - 6, y2);
      ctx.stroke();
    }

    // Silhouetted tropical angsana leaves in top corners for depth
    ctx.fillStyle = 'rgba(28, 20, 24, 0.76)';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(10 + i * 14 + snapPx(sway * 0.5), 4 + (i % 2) * 6, 10, 5);
      ctx.fillRect(W - 24 - i * 14 - snapPx(sway * 0.5), 6 + (i % 2) * 6, 10, 5);
    }
    ctx.restore();
  }

  // ============================================================
  // MAIN 60 FPS RENDER & ANIMATION LOOP
  // ============================================================

  function tick(ts) {
    if (ended) return;
    const rawDt = lastTs ? Math.min(0.06, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    const simDt = feel.step(rawDt);
    elapsed += simDt;
    if (routePulse > 0) routePulse = Math.max(0, routePulse - rawDt * 2.2);
    if (impactFrameMs > 0) impactFrameMs = Math.max(0, impactFrameMs - rawDt * 1000);

    // Smooth camera zoom when combo >= 3 or timeLeft < 10s
    const targetZoom = combo >= 3 || timeLeft < 10 ? 1.042 : 1.0;
    camZoom += (targetZoom - camZoom) * Math.min(1, rawDt * 5.0);

    // Update rotation/break smear arcs
    for (let i = tileSmears.length - 1; i >= 0; i--) {
      tileSmears[i].life -= rawDt;
      if (tileSmears[i].life <= 0) tileSmears.splice(i, 1);
    }

    // Rising coffee steam from Kedai Hok Seng diorama window
    if (Math.random() < simDt * 5) {
      shopSteam.push({
        x: DIORAMA_X + 132 + Math.random() * 68,
        y: DIORAMA_Y + 172,
        vx: 3 + Math.random() * 5,
        vy: -15 - Math.random() * 8,
        life: 1
      });
    }
    for (let i = shopSteam.length - 1; i >= 0; i--) {
      const p = shopSteam[i];
      p.life -= simDt * 1.1;
      p.x += p.vx * simDt;
      p.y += p.vy * simDt;
      if (p.life <= 0) shopSteam.splice(i, 1);
    }

    // Tile flash cooldown
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        if (gridData[r][c].flashT > 0) {
          gridData[r][c].flashT = Math.max(0, gridData[r][c].flashT - rawDt);
        }
      }
    }

    // Update ambient cars & exhaust
    const { visited } = findConnected();
    const jamsLeft = gridData.flat().filter((t) => t.jammed).length;
    const speedMult = jamsLeft === 0 ? 1.55 : 0.6;
    for (const car of streetCars) {
      car.x += car.dir * car.spd * speedMult * simDt;
      if (car.dir > 0 && car.x > DIORAMA_X + DIORAMA_W + 24) car.x = DIORAMA_X - 24;
      if (car.dir < 0 && car.x < DIORAMA_X - 24) car.x = DIORAMA_X + DIORAMA_W + 24;
      if (Math.random() < simDt * 5) {
        exhaustPuffs.push({
          x: car.x - car.dir * 16,
          y: car.y + 4,
          vx: -car.dir * 12,
          vy: -16 - Math.random() * 10,
          life: 1
        });
      }
    }
    for (let i = exhaustPuffs.length - 1; i >= 0; i--) {
      const p = exhaustPuffs[i];
      p.life -= simDt * 1.4;
      p.x += p.vx * simDt;
      p.y += p.vy * simDt;
      if (p.life <= 0) exhaustPuffs.splice(i, 1);
    }

    // Update waving customers walking into kopitiam
    for (let i = happyCustomers.length - 1; i >= 0; i--) {
      const c = happyCustomers[i];
      c.x += 58 * simDt;
      if (c.x >= c.targetX) {
        happyCustomers.splice(i, 1);
      }
    }

    // Solved pickup glide animation along polyline
    if (solvedRoute && solvedRoute.length >= 2) {
      solvedAnimP = Math.min(1, solvedAnimP + rawDt * 1.15);
    }

    const criticalIntensity = timeLeft <= cfg.urgentSec ? 1 - Math.max(0, timeLeft) / Math.max(1, cfg.urgentSec) : 0;

    scene.render(elapsed, {
      feel,
      atmosphere: {
        godRays: true,
        dust: true,
        bokeh: true,
        lanterns: [
          { x: DIORAMA_X + 180, y: DIORAMA_Y + 170, r: 70, color: 'rgba(255, 202, 92, 0.34)', phase: 0.4 },
          { x: BOARD_X + 448, y: BOARD_Y + 340, r: 58, color: 'rgba(255, 202, 92, 0.28)', phase: 1.5 }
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
        const optBg = getMinigameArtImage('day4_traffic', 'bg') || getArtImage('mg_bg_day4_street_dawn');
        if (optBg) {
          ctx.drawImage(optBg, 0, 0, W, H);
          ctx.restore();
          return;
        }
        const cached = cache.getOrBake('day4_dawn_asphalt_bg', W, H, (octx, ow, oh) => {
          drawWetAsphaltTexture(octx, 0, 0, ow, oh, { base: '#2B2433', wet: '#1E2D47' });
          // Outer teak board frame around 5x5 street puzzle
          drawWarmPixelFrame(octx, BOARD_X - 8, BOARD_Y - 8, 5 * TILE_W + 4 * TILE_GAP + 16, 5 * TILE_H + 4 * TILE_GAP + 16, {
            fill: '#1E1824',
            border: WARM_OUTLINE.woodFrame,
            bevel: WARM_OUTLINE.woodHi
          });
        });
        if (cached) ctx.drawImage(cached, 0, 0);
        ctx.restore();
      },
      drawEntities: (ctx, W, H, t) => {
        ctx.save();
        if (camZoom > 1.001) {
          ctx.translate(W / 2, H / 2);
          ctx.scale(camZoom, camZoom);
          ctx.translate(-W / 2, -H / 2);
        }
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 5; c++) {
            drawRoadTileOnCanvas(ctx, r, c, gridData[r][c], visited.has(`${r},${c}`), t);
          }
        }

        // Rotation & barricade-break smear motion arcs
        for (const sm of tileSmears) {
          const p = Math.max(0, sm.life / sm.maxLife);
          ctx.save();
          ctx.globalAlpha = p * 0.85;
          ctx.strokeStyle = sm.kind === 'break' ? '#FFD166' : '#8BF5CB';
          ctx.lineWidth = sm.kind === 'break' ? 5 : 3.5;
          ctx.beginPath();
          if (sm.kind === 'break') {
            ctx.arc(snapPx(sm.x), snapPx(sm.y), 18 + (1 - p) * 28, 0, Math.PI * 2);
          } else {
            ctx.arc(snapPx(sm.x), snapPx(sm.y), 26, -Math.PI * 0.4 + (1 - p) * 1.4, Math.PI * 0.35 + (1 - p) * 1.4);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Animated solved supply pickup cruising along emerald route!
        if (solvedRoute && solvedRoute.length >= 2) {
          const pts = solvedRoute.map(([rr, cc]) => tileCenter(rr, cc));
          ctx.save();
          ctx.strokeStyle = 'rgba(82, 183, 136, 0.85)';
          ctx.lineWidth = 5;
          ctx.beginPath();
          pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
          ctx.stroke();
          ctx.restore();

          const segFloat = solvedAnimP * (pts.length - 1);
          const segIdx = Math.min(pts.length - 2, Math.floor(segFloat));
          const lp = segFloat - segIdx;
          const px = pts[segIdx].x + (pts[segIdx + 1].x - pts[segIdx].x) * lp;
          const py = pts[segIdx].y + (pts[segIdx + 1].y - pts[segIdx].y) * lp;
          const facingRight = pts[segIdx + 1].x >= pts[segIdx].x;
          drawPickupPixel(ctx, px, py - 4, t, facingRight, true);
        }

        // Right-side live kopitiam street diorama
        drawStreetDiorama(ctx, visited.size, jamsLeft, t);
        ctx.restore();
      },
      drawFg: (ctx, W, H, t) => {
        drawForegroundPowerLines(ctx, W, H, t);
        if (combo >= 2) {
          drawDiegeticComboMeter(ctx, BOARD_X + 76, BOARD_Y + 18, combo);
        }
        // Short warm monochrome-accent impact frame on barricade shatter or route solve
        if (impactFrameMs > 0) {
          const alpha = Math.min(0.8, impactFrameMs / 70);
          ctx.save();
          ctx.fillStyle = `rgba(36, 20, 14, ${(alpha * 0.65).toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = `rgba(255, 245, 220, ${(alpha * 0.82).toFixed(2)})`;
          ctx.fillRect(0, snapPx(H * 0.4), W, snapPx(H * 0.2));
          ctx.fillStyle = impactAccent;
          ctx.fillRect(0, snapPx(H * 0.4) - 4, W, 4);
          ctx.fillRect(0, snapPx(H * 0.6), W, 4);
          ctx.restore();
        }
      }
    });

    rafId = requestAnimationFrame(tick);
  }

  const timerInterval = setInterval(() => {
    if (ended || finishing) return;
    timeLeft--;
    if (timerEl) {
      timerEl.textContent = `${timeLeft}s`;
      if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
    }
    updateMinigameTimerBar(root, 'mg4-tbar', timeLeft, maxDuration, cfg.urgentSec);
    if (timeLeft > 0 && timeLeft <= cfg.urgentSec) {
      sfx.mgHeartbeat(1 - timeLeft / Math.max(1, cfg.urgentSec));
    }
    if (timeLeft <= 0) {
      triggerTimeoutLoss();
    }
  }, 1000);

  function endGame(won) {
    if (ended) return;
    ended = true;
    clearInterval(timerInterval);
    clearTimeout(finishTimeout);
    cancelAnimationFrame(rafId);
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('keydown', onKeyDown);
    }
    finish(won);
  }

  updateMinigameTimerBar(root, 'mg4-tbar', timeLeft, maxDuration, cfg.urgentSec);
  syncHudAndCheckWin();
  rafId = requestAnimationFrame(tick);
}
