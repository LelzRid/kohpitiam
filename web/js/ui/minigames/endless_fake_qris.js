// ENDLESS HARDCORE MINIGAME 3: AUDIT FORENSIK QRIS — Close-Up Kopitiam Cashier Pixel-Art Canvas (ASFTU × Stardew)

import { MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import { getArtImage, getPortraitUrl } from '../../render/pixelArtAtlas.js';
import {
  createGameFeelEngine,
  createThreeLayerScene,
  drawContactShadow,
  drawDiegeticComboMeter,
  drawKopitiamTilesTexture,
  drawMinigamePixelIcon,
  drawOrderedDither,
  drawWarmPixelFrame,
  drawWoodGrainTexture,
  renderMinigamePixelIcon,
  snapPx,
  WARM_OUTLINE
} from '../../render/minigameVisualKit.js';
import {
  renderMinigameComboMeter,
  renderMinigameTimerBar,
  showMinigameOutcomeBanner,
  shuffleCards,
  spawnMinigameFloatPop,
  triggerStageShake,
  updateMinigameComboMeter,
  updateMinigameTimerBar
} from './shared.js';

const STAGE_W = 820;
const STAGE_H = 430;

// Interactive physical cashier counter buttons directly on Canvas
const BTN_OK = { x: 404, y: 356, w: 184, h: 52 };
const BTN_FAKE = { x: 604, y: 356, w: 184, h: 52 };
const PHONE_RECT = { x: 416, y: 26, w: 360, h: 314 };
const PHONE_SCREEN = { x: 432, y: 54, w: 328, h: 268 };

export function runEndlessFakeQris(root, state, finish) {
  const cfg = MINIGAME_BALANCE.endless_fake_qris;
  const maxDuration = cfg.durationSec;
  const cases = shuffleCards([
    { merchant: 'KEDAI KOPI HOK SENG', bill: 'Rp54.000', paid: 'Rp54.000', status: 'BERHASIL', isOkStatus: true, ref: 'QR-992841', valid: true, why: 'Merchant, nominal, & status cocok 100%.' },
    { merchant: 'KEDAI KOPI HOK SANG', bill: 'Rp68.000', paid: 'Rp68.000', status: 'BERHASIL', isOkStatus: true, ref: 'QR-881204', valid: false, why: 'Nama merchant salah eja ("HOK SANG" = rekening penipu!).' },
    { merchant: 'KEDAI KOPI HOK SENG', bill: 'Rp82.000', paid: 'Rp8.200', status: 'BERHASIL', isOkStatus: true, ref: 'QR-773129', valid: false, why: 'Nominal kurang satu nol (Rp8.200 bukan Rp82.000!).' },
    { merchant: 'KEDAI KOPI HOK SENG', bill: 'Rp45.000', paid: 'Rp45.000', status: 'MENUNGGU (PENDING)', isOkStatus: false, ref: 'QR-000000', valid: false, why: 'Status masih PENDING & belum masuk mutasi!' },
    { merchant: 'KEDAI KOPI HOK SENG', bill: 'Rp39.000', paid: 'Rp39.000', status: 'BERHASIL', isOkStatus: true, ref: 'QR-541822', valid: true, why: 'Struk resmi & terverifikasi masuk kas.' },
    { merchant: 'BRYAN CAFE SEBERANG', bill: 'Rp75.000', paid: 'Rp75.000', status: 'BERHASIL', isOkStatus: true, ref: 'QR-441092', valid: false, why: 'Struk transfer milik toko seberang, bukan Hok Seng!' }
  ]).slice(0, cfg.totalCases);

  let idx = 0;
  let score = 0;
  let combo = 0;
  let timeLeft = maxDuration;
  let ended = false;
  let locked = false;
  let advanceTimeout = 0;
  let finishTimeout = 0;
  let rafId = 0;
  let lastTs = 0;
  let elapsed = 0;

  // Interactive visual states
  const caseResults = cases.map(() => null); // null | true | false
  let mouse = { x: PHONE_SCREEN.x + 160, y: PHONE_SCREEN.y + 120, inside: false };
  let hoverBtn = null; // 'ok' | 'fake' | null
  let drawerOpen = 0; // 0..1 physical cash register drawer open amount!
  let drawerTarget = 0;
  let verdict = null; // { text, good, t }
  let phoneSlide = 0; // 0 -> 1 smooth phone entry per case
  let screenFlash = { col: null, t: 0 };

  root.innerHTML = `
    <div class="mg-stage-shell mg-pixel-shell" id="mge3-stage">
      <div class="mg-header">
        <div>
          <span class="pixel-badge danger">KRISIS ENDLESS • AUDIT FORENSIK QRIS</span>
          <h2 id="mge3-title" style="margin-top:6px;display:flex;align-items:center;gap:8px;">
            ${renderMinigamePixelIcon('qris', '', 22)} Cek Bukti Transfer QRIS (1/${cases.length})
          </h2>
        </div>
        <div class="mg-hud-right">
          ${renderMinigameComboMeter('mge3-combo')}
          <span id="mge3-score" class="pixel-badge gold">BENAR: 0 / ${cfg.minCorrectToWin}</span>
          <div id="mge3-timer" class="mg-timer">${timeLeft}s</div>
        </div>
      </div>
      ${renderMinigameTimerBar('mge3-tbar', 'cyan')}

      <div class="mg-canvas-frame">
        <canvas id="mge3-canvas" class="mg-canvas mg-stage-canvas" width="${STAGE_W}" height="${STAGE_H}"></canvas>
      </div>

      <div class="mg-stage-footer">
        <img src="${getPortraitUrl('awen')}" class="mg-res-portrait" style="width:40px;height:40px;" alt="Awen" />
        <div id="mge3-feedback" class="mg-footer-msg">
          Sorot layar HP pelanggan dengan <strong>scanner UV</strong> — cocokkan Merchant, Nominal, & Status dengan POS kasir!
        </div>
        <div class="mg-key-hints mono">[A/←] TERIMA • [D/→] TOLAK</div>
      </div>
    </div>
  `;

  const stageEl = root.querySelector('#mge3-stage');
  const canvas = root.querySelector('#mge3-canvas');
  const titleEl = root.querySelector('#mge3-title');
  const scoreEl = root.querySelector('#mge3-score');
  const timerEl = root.querySelector('#mge3-timer');
  const feedbackEl = root.querySelector('#mge3-feedback');

  const scene = createThreeLayerScene(canvas, STAGE_W, STAGE_H, 'golden');
  const feel = createGameFeelEngine();

  function triggerOutcome(won) {
    if (ended) return;
    locked = true;
    clearInterval(timerInt);
    clearTimeout(advanceTimeout);
    if (won) {
      sfx.mgSuccess(2);
      sfx.mgWhoosh(1);
      feel.spawnParticles(210, 340, 'spark', 24);
    } else {
      sfx.mgBuzz();
      feel.triggerDirectionalShake(10, 4, 0.28);
      triggerStageShake(stageEl, 'hard');
    }
    showMinigameOutcomeBanner(
      stageEl,
      won,
      won ? `AUDIT QRIS AKURAT (${score}/${cases.length})!` : `KEBOBOLAN STRUK PALSU (${score}/${cases.length})!`,
      won ? 'Seluruh transaksi aman tanpa kebocoran kas!' : 'Sebagian struk editan lolos di meja kasir.'
    );
    finishTimeout = setTimeout(() => endGame(won), 680);
  }

  function advanceCase() {
    if (ended) return;
    if (idx >= cases.length) {
      triggerOutcome(score >= cfg.minCorrectToWin);
      return;
    }
    locked = false;
    verdict = null;
    drawerTarget = 0;
    phoneSlide = 0;
    if (titleEl) {
      titleEl.innerHTML = `${renderMinigamePixelIcon('qris', '', 22)} Cek Bukti Transfer QRIS (${idx + 1}/${cases.length})`;
    }
    if (scoreEl) scoreEl.textContent = `BENAR: ${score} / ${cfg.minCorrectToWin}`;
  }

  function judge(saidValid) {
    if (ended || locked || idx >= cases.length) return;
    locked = true;
    const c = cases[idx];
    const btnKey = saidValid ? 'btn_ok' : 'btn_fake';

    const resolveJudgment = () => {
      if (ended) return;
      const isCorrect = saidValid === c.valid;
      caseResults[idx] = isCorrect;

      verdict = {
        text: isCorrect ? (c.valid ? 'SAH! MASUK KAS' : 'PALSU TERBONGKAR!') : 'SALAH AUDIT!',
        good: isCorrect,
        t: 0
      };
      feel.triggerSquash('verdict_stamp', 1.32, 0.72, 0.28);

      if (isCorrect) {
        score++;
        combo++;
        updateMinigameComboMeter(root, 'mge3-combo', combo);
        if (scoreEl) scoreEl.textContent = `BENAR: ${score} / ${cfg.minCorrectToWin}`;

        sfx.stamp();
        sfx.mgCombo(combo);
        feel.triggerHitstop(65);
        feel.triggerDirectionalShake(0, 6, 0.18);
        screenFlash = { col: 'rgba(82, 183, 136, 0.35)', t: 0.34 };

        if (c.valid) {
          // Physical cash register drawer glides open with coin chime & gold sparkles!
          drawerTarget = 1;
          sfx.coin(combo);
          feel.spawnParticles(192, 344, 'spark', 16);
          feel.spawnFloatNumber(192, 304, `+${c.bill}`, '#FFF1C9', { size: 15 });
        } else {
          feel.spawnParticles(PHONE_SCREEN.x + 164, PHONE_SCREEN.y + 130, 'good', 14);
          feel.spawnFloatNumber(PHONE_SCREEN.x + 164, PHONE_SCREEN.y + 92, 'PENIPU GAGAL!', '#8BF5CB', { size: 15 });
        }
        spawnMinigameFloatPop(stageEl, 'TEPAT! +1', 'good');
        if (feedbackEl) feedbackEl.innerHTML = `<strong class="text-good">TEPAT!</strong> ${c.why}`;
      } else {
        combo = 0;
        updateMinigameComboMeter(root, 'mge3-combo', combo);
        sfx.mgBuzz();
        feel.triggerDirectionalShake(10, 3, 0.24);
        screenFlash = { col: 'rgba(232, 93, 93, 0.42)', t: 0.42 };
        feel.spawnParticles(PHONE_SCREEN.x + 164, PHONE_SCREEN.y + 130, 'bad', 14);
        feel.spawnFloatNumber(PHONE_SCREEN.x + 164, PHONE_SCREEN.y + 96, 'KECOLONGAN!', '#FFB0B0', { size: 15 });
        triggerStageShake(stageEl, 'hard');
        spawnMinigameFloatPop(stageEl, 'KECOLONGAN!', 'bad');
        if (feedbackEl) feedbackEl.innerHTML = `<strong class="text-danger">SALAH!</strong> ${c.why}`;
      }

      advanceTimeout = setTimeout(() => {
        idx++;
        advanceCase();
      }, 680);
    };

    feel.triggerSquash(btnKey, 1.18, 0.82, 0.2);
    feel.scheduleAnticipation(42, resolveJudgment);
    if (typeof window === 'undefined' || !window.requestAnimationFrame) resolveJudgment();
  }

  function isInside(mx, my, rect) {
    return mx >= rect.x && mx <= rect.x + rect.w && my >= rect.y && my <= rect.y + rect.h;
  }

  function getLogicalPoint(e) {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * STAGE_W,
      y: ((e.clientY - rect.top) / rect.height) * STAGE_H
    };
  }

  if (canvas) {
    canvas.onpointermove = (e) => {
      const pt = getLogicalPoint(e);
      if (!pt) return;
      mouse = { x: pt.x, y: pt.y, inside: true };
      if (isInside(pt.x, pt.y, BTN_OK)) hoverBtn = 'ok';
      else if (isInside(pt.x, pt.y, BTN_FAKE)) hoverBtn = 'fake';
      else hoverBtn = null;
    };
    canvas.onpointerleave = () => {
      mouse.inside = false;
      hoverBtn = null;
    };
    canvas.onpointerdown = (e) => {
      if (ended || locked) return;
      const pt = getLogicalPoint(e);
      if (!pt) return;
      mouse = { x: pt.x, y: pt.y, inside: true };
      if (isInside(pt.x, pt.y, BTN_OK)) judge(true);
      else if (isInside(pt.x, pt.y, BTN_FAKE)) judge(false);
    };
    // Deterministic test hooks
    canvas._qrisJudge = judge;
    canvas._qrisGetCases = () => cases;
    canvas._qrisGetVerdict = () => verdict;
  }

  const onKeyDown = (e) => {
    if (ended || locked) return;
    if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft' || e.key === '1') {
      e.preventDefault();
      judge(true);
    } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight' || e.key === '2') {
      e.preventDefault();
      judge(false);
    }
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKeyDown);
  }

  // ============================================================
  // PIXEL-ART CASHIER CORNER, ACRYL QRIS STAND, POS & UV SCANNER
  // ============================================================

  function drawQrMatrixPixel(ctx, x, y, size, seed = 1) {
    const ix = snapPx(x);
    const iy = snapPx(y);
    const s = snapPx(size);
    const cell = Math.max(2, Math.floor(s / 11));
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(ix - 2, iy - 2, s + 4, s + 4);
    ctx.fillStyle = '#FFFDF6';
    ctx.fillRect(ix, iy, s, s);
    // Finder squares (top-left, top-right, bottom-left)
    const drawFinder = (fx, fy) => {
      ctx.fillStyle = '#2A1A14';
      ctx.fillRect(fx, fy, cell * 3, cell * 3);
      ctx.fillStyle = '#FFFDF6';
      ctx.fillRect(fx + cell, fy + cell, cell, cell);
    };
    drawFinder(ix + cell, iy + cell);
    drawFinder(ix + cell * 7, iy + cell);
    drawFinder(ix + cell, iy + cell * 7);
    // Deterministic QR data modules
    for (let r = 1; r <= 9; r++) {
      for (let c = 1; c <= 9; c++) {
        if ((r <= 4 && c <= 4) || (r <= 4 && c >= 7) || (r >= 7 && c <= 4)) continue;
        if (((r * 7 + c * 13 + seed * 5) % 3) !== 0) {
          ctx.fillStyle = (r === 5 && c === 5) ? '#C93B3B' : '#2A1A14';
          ctx.fillRect(ix + c * cell, iy + r * cell, cell, cell);
        }
      }
    }
  }

  function drawAcrylicQrisStand(ctx, t) {
    const optStand = getArtImage('mg_prop_qris_acrylic_stand');
    const sx = 24;
    const sy = 34;
    if (optStand) {
      ctx.drawImage(optStand, sx, sy, 108, 136);
      return;
    }
    drawContactShadow(ctx, sx + 54, sy + 132, 48, 8, 'golden');
    // Wooden stand base
    drawWarmPixelFrame(ctx, sx + 6, sy + 114, 96, 20, { fill: '#5C3A21', bevel: '#D9A441', shadow: false });
    // Clear acrylic frame with warm glare sweep
    ctx.fillStyle = 'rgba(218, 240, 248, 0.24)';
    ctx.fillRect(sx + 8, sy, 92, 116);
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 8, sy, 92, 116);
    // Inner cream QRIS card
    ctx.fillStyle = '#FFF9EB';
    ctx.fillRect(sx + 14, sy + 8, 80, 100);
    ctx.fillStyle = '#C93B3B';
    ctx.fillRect(sx + 14, sy + 8, 80, 18);
    ctx.fillStyle = '#FFF9EB';
    ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('QRIS RESMI', sx + 54, sy + 20);
    drawQrMatrixPixel(ctx, sx + 26, sy + 32, 56, 3);
    ctx.fillStyle = '#2A1A14';
    ctx.font = '800 8.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('HOK SENG 1998', sx + 54, sy + 101);
    // Shimmering acrylic reflection bar
    const glare = (((t * 0.4) % 1.8) - 0.3);
    if (glare >= 0 && glare <= 1) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(sx + 10, snapPx(sy + glare * 96), 88, 10);
    }
  }

  function drawCashRegisterAndPos(ctx, curCase, t) {
    // 1. POS Terminal Screen (top-center left: x=144..382, y=28..214)
    drawContactShadow(ctx, 264, 218, 118, 10, 'golden');
    drawWarmPixelFrame(ctx, 144, 28, 238, 188, { fill: '#231A15', bevel: '#D9A441', shadow: false });

    // Glowing emerald-espresso POS LCD screen
    ctx.fillStyle = '#13241D';
    ctx.fillRect(156, 42, 214, 134);
    ctx.strokeStyle = '#52B788';
    ctx.lineWidth = 2;
    ctx.strokeRect(156, 42, 214, 134);

    // Blinking POS online LED
    ctx.fillStyle = Math.sin(t * 5) > -0.3 ? '#52B788' : '#1E5C48';
    ctx.fillRect(354, 48, 8, 8);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#8BF5CB';
    ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`TERMINAL POS • STRUK #${Math.min(cases.length, idx + 1)}`, 166, 61);

    ctx.fillStyle = 'rgba(82, 183, 136, 0.35)';
    ctx.fillRect(164, 68, 198, 2);

    ctx.fillStyle = '#CBB79C';
    ctx.font = '700 10.5px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText('MERCHANT RESMI:', 166, 86);
    ctx.fillStyle = '#FFF1C9';
    ctx.font = '800 13px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('KEDAI KOPI HOK SENG', 166, 104);

    ctx.fillStyle = '#CBB79C';
    ctx.font = '700 10.5px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText('TOTAL TAGIHAN:', 166, 126);
    ctx.fillStyle = '#FFD166';
    ctx.font = '800 22px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(curCase ? curCase.bill : 'Rp0', 166, 152);

    ctx.fillStyle = '#8BF5CB';
    ctx.font = '700 10px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText('Wajib cocok: Nama + Nominal + BERHASIL', 166, 170);

    // 5 Case Audit Progress LEDs on POS bezel
    for (let i = 0; i < cases.length; i++) {
      const lx = 166 + i * 24;
      const ly = 186;
      const res = caseResults[i];
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(lx - 2, ly - 2, 18, 14);
      ctx.fillStyle = res === true ? '#52B788' : res === false ? '#E85D5D' : i === idx ? '#FFD166' : '#3C2D24';
      ctx.fillRect(lx, ly, 14, 10);
    }

    // 2. Vintage Brass Cash Register Base + Sliding Drawer (x=34..374, y=236..406)
    drawContactShadow(ctx, 204, 404, 174, 12, 'golden');
    drawWarmPixelFrame(ctx, 34, 236, 340, 100, { fill: '#4A2B18', bevel: '#D9A441', shadow: false });
    // Brass register keypad rows
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(54 + c * 46, 250 + r * 24, 34, 16);
        ctx.fillStyle = r === 0 && c === 5 ? '#52B788' : '#E8D5AE';
        ctx.fillRect(56 + c * 46, 252 + r * 24, 30, 12);
      }
    }
    ctx.fillStyle = '#FAD4A6';
    ctx.font = '800 10.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(drawerOpen > 0.2 ? 'LACI KASIR TERBUKA! DANA AMAN!' : 'LACI KASIR • SIAP VERIFIKASI', 204, 322);

    // Animated physical sliding cash drawer!
    const slideY = snapPx(drawerOpen * 44);
    const drawerY = 336 + slideY;
    if (drawerOpen > 0.05) {
      // Exposed interior cash tray with stacked golden coins & crisp rupiah bills!
      ctx.fillStyle = '#2A1A14';
      ctx.fillRect(50, 336, 308, slideY + 6);
      ctx.fillStyle = '#38261B';
      ctx.fillRect(56, 338, 296, slideY + 2);
      // Green & blue Rupiah bill stacks
      ctx.fillStyle = '#2E8B6A';
      ctx.fillRect(68, 342, 74, Math.max(4, slideY - 4));
      ctx.fillStyle = '#4EA8DE';
      ctx.fillRect(154, 342, 74, Math.max(4, slideY - 4));
      // Gleaming brass coins inside coin tray
      for (let i = 0; i < 4; i++) {
        drawMinigamePixelIcon(ctx, 'coin', 256 + i * 22, 340 + Math.min(18, slideY * 0.55), 16);
      }
    }
    // Front wooden drawer face with brass pull handle
    drawWarmPixelFrame(ctx, 44, Math.min(378, drawerY), 320, 34, { fill: '#5C3A21', bevel: '#D9A441', shadow: false });
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(172, Math.min(392, drawerY + 13), 64, 8);
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(176, Math.min(395, drawerY + 16), 56, 3);
  }

  function drawCustomerSmartphone(ctx, curCase, t) {
    if (!curCase) return;
    const slideOffX = snapPx((1 - phoneSlide) * 48);
    const breathY = snapPx(Math.sin(t * 2.6) * 1.4);
    const px = PHONE_RECT.x + slideOffX;
    const py = PHONE_RECT.y + breathY;

    drawContactShadow(ctx, px + PHONE_RECT.w / 2, py + PHONE_RECT.h + 4, 165, 10, 'golden');

    // Smartphone dark indigo metallic bezel (never pure #000000)
    drawWarmPixelFrame(ctx, px, py, PHONE_RECT.w, PHONE_RECT.h, {
      fill: '#1D1D2E',
      border: '#3A3A54',
      bevel: '#6E7DA2',
      outline: WARM_OUTLINE.night,
      shadow: false
    });
    // Speaker notch
    ctx.fillStyle = '#3A3A54';
    ctx.fillRect(px + PHONE_RECT.w / 2 - 36, py + 11, 72, 7);

    // Bright parchment-white smartphone receipt screen
    const sx = PHONE_SCREEN.x + slideOffX;
    const sy = PHONE_SCREEN.y + breathY;
    const sw = PHONE_SCREEN.w;
    const sh = PHONE_SCREEN.h;
    ctx.fillStyle = '#FFFDF6';
    ctx.fillRect(sx, sy, sw, sh);

    ctx.save();
    ctx.beginPath();
    ctx.rect(sx, sy, sw, sh);
    ctx.clip();

    // Subtle pixel glitch horizontal slice offset ONLY on fake receipts when UV scanner sweeps nearby!
    const uvY = mouse.inside && isInside(mouse.x, mouse.y, PHONE_SCREEN)
      ? mouse.y
      : sy + (((t * 110) % sh) + sh) % sh;
    const fakeGlitchJitter = !curCase.valid && Math.sin(t * 19) > 0.72 ? (Math.sin(t * 47) > 0 ? 2 : -2) : 0;

    // Receipt header bar
    ctx.fillStyle = '#F2EAD9';
    ctx.fillRect(sx, sy, sw, 56);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(sx + 14, sy + 55, sw - 28, 2);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#5C402B';
    ctx.font = '800 11.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('BUKTI BAYAR QRIS', sx + 16, sy + 22);

    // Status pill with animated blink for PENDING
    const statusOk = curCase.isOkStatus;
    const blinkPending = !statusOk && Math.sin(t * 8) > 0;
    ctx.fillStyle = statusOk ? '#DCFCE7' : blinkPending ? '#FEF3C7' : '#FDE68A';
    ctx.fillRect(sx + 16, sy + 29, 178, 20);
    ctx.fillStyle = statusOk ? '#15803D' : '#B45309';
    ctx.font = '800 11.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(curCase.status, sx + 24, sy + 43);

    // Mini QR matrix on receipt top-right
    drawQrMatrixPixel(ctx, sx + sw - 54, sy + 8, 40, idx + 2);

    // Receipt key forensic fields (razor-sharp readable monospace!)
    ctx.fillStyle = '#6B4E37';
    ctx.font = '700 11.5px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText('Penerima:', sx + 18, sy + 82);
    ctx.fillStyle = '#1E1410';
    ctx.font = '800 14.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(curCase.merchant, sx + 18 + fakeGlitchJitter, sy + 104);

    ctx.fillStyle = '#6B4E37';
    ctx.font = '700 11.5px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText('Nominal Transfer:', sx + 18, sy + 136);
    ctx.fillStyle = '#1E1410';
    ctx.font = '800 24px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(curCase.paid, sx + 18 - fakeGlitchJitter, sy + 166);

    ctx.fillStyle = '#6B4E37';
    ctx.font = '700 11.5px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText('No. Referensi:', sx + 18, sy + 198);
    ctx.fillStyle = '#2C1B12';
    ctx.font = '800 13px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(curCase.ref, sx + 116, sy + 198);

    // Subtle forensic glitch scanline artifact on fake receipt right under the UV beam
    if (!curCase.valid && Math.abs(uvY - (sy + 135)) < 75) {
      ctx.fillStyle = 'rgba(217, 78, 138, 0.14)';
      ctx.fillRect(sx + 10, snapPx(uvY - 3), sw - 20, 4);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fillRect(sx + 14, snapPx(uvY + 2), sw - 28, 3);
    }

    // UV / Optical Scanner glowing cyan-violet beam sweeping across phone screen!
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    const uvGrad = ctx.createLinearGradient(0, uvY - 22, 0, uvY + 22);
    uvGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    uvGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.22)');
    uvGrad.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = uvGrad;
    ctx.fillRect(sx, uvY - 22, sw, 44);
    ctx.restore();

    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(sx, snapPx(uvY), sw, 2);
    ctx.fillStyle = 'rgba(167, 139, 250, 0.85)';
    ctx.fillRect(sx, snapPx(uvY + 2), sw, 1);

    // Footer tip inside receipt
    ctx.fillStyle = '#64748B';
    ctx.font = '700 10.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('UV SCANNER AKTIF • CEK EJAAN & NOL', sx + 18, sy + sh - 14);

    // Screen flash on judgment
    if (screenFlash.t > 0 && screenFlash.col) {
      ctx.fillStyle = screenFlash.col;
      ctx.fillRect(sx, sy, sw, sh);
    }

    // Bouncing Verdict Stamp right on phone screen!
    if (verdict) {
      const sq = feel.sampleSquash('verdict_stamp');
      ctx.save();
      ctx.translate(sx + sw / 2, sy + sh / 2);
      ctx.rotate(-0.14);
      ctx.scale(sq.sx, sq.sy);
      ctx.fillStyle = verdict.good ? 'rgba(22, 148, 92, 0.95)' : 'rgba(185, 28, 28, 0.95)';
      ctx.fillRect(-118, -24, 236, 48);
      ctx.strokeStyle = verdict.good ? '#BBF7D0' : '#FECACA';
      ctx.lineWidth = 3;
      ctx.strokeRect(-114, -20, 228, 40);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 16px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(verdict.text, 0, 6);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawTactileCanvasButton(ctx, rect, opts) {
    const { id, label, sub, fill, border, bevel, iconId, hovered } = opts;
    const sq = feel.sampleSquash(id);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;

    ctx.save();
    ctx.translate(snapPx(cx), snapPx(cy));
    ctx.scale(sq.sx, sq.sy);
    ctx.translate(-snapPx(rect.w / 2), -snapPx(rect.h / 2));

    drawWarmPixelFrame(ctx, 0, 0, rect.w, rect.h, {
      fill: hovered ? bevel : fill,
      border,
      bevel: hovered ? '#FFF1C9' : bevel,
      shadow: true
    });
    drawMinigamePixelIcon(ctx, iconId, 24, rect.h / 2, 20);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFDF5';
    ctx.font = '800 13px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText(label, 42, 24);
    ctx.fillStyle = '#FAD4A6';
    ctx.font = '700 10.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(sub, 42, 40);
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

    phoneSlide = Math.min(1, phoneSlide + rawDt * 4.5);
    drawerOpen += (drawerTarget - drawerOpen) * Math.min(1, rawDt * 11);
    if (screenFlash.t > 0) screenFlash.t = Math.max(0, screenFlash.t - rawDt);

    const curCase = cases[Math.min(idx, cases.length - 1)];
    const criticalIntensity = timeLeft <= cfg.urgentSec ? 1 - Math.max(0, timeLeft) / Math.max(1, cfg.urgentSec) : 0;

    scene.render(elapsed, {
      feel,
      atmosphere: {
        dust: true,
        bokeh: true,
        lanterns: [
          { x: 260, y: 20, r: 160, color: 'rgba(255, 214, 118, 0.28)', phase: 0.2 },
          { x: 600, y: 30, r: 150, color: 'rgba(140, 210, 255, 0.2)', phase: 1.8 }
        ],
        criticalIntensity
      },
      drawBg: (ctx, W, H, cache) => {
        const optBg = getArtImage('mg_bg_qris_cashier_desk');
        if (optBg) {
          ctx.drawImage(optBg, 0, 0, W, H);
          return;
        }
        const cached = cache.getOrBake('qris_cashier_desk_bg', W, H, (octx, ow, oh) => {
          // Upper back kopitiam wall tile strip
          drawKopitiamTilesTexture(octx, 0, 0, ow, 168, {
            tileSize: 28,
            tileA: '#EBD9B7',
            tileB: '#246E54',
            grout: '#4A2B18'
          });
          octx.fillStyle = 'rgba(34, 21, 14, 0.62)';
          octx.fillRect(0, 0, ow, 168);

          // Lower warm teak cashier counter surface
          drawWoodGrainTexture(octx, 0, 168, ow, oh - 168, {
            base: '#683C22',
            dark: '#422313',
            light: '#8E5835',
            plankH: 26
          });
          octx.fillStyle = WARM_OUTLINE.primary;
          octx.fillRect(0, 166, ow, 4);
          octx.fillStyle = '#D9A441';
          octx.fillRect(0, 170, ow, 2);
          drawOrderedDither(octx, 0, 172, ow, 14, WARM_OUTLINE.primary, 0.35, 2);
        });
        if (cached) ctx.drawImage(cached, 0, 0);
      },
      drawEntities: (ctx, W, H, t) => {
        drawAcrylicQrisStand(ctx, t);
        drawCashRegisterAndPos(ctx, curCase, t);
        drawCustomerSmartphone(ctx, curCase, t);

        drawTactileCanvasButton(ctx, BTN_OK, {
          id: 'btn_ok',
          label: 'TERIMA (SAH)',
          sub: '[A / ←] BUKA KASIR',
          fill: '#1E6B52',
          border: '#144535',
          bevel: '#52B788',
          iconId: 'stamp_ok',
          hovered: hoverBtn === 'ok' && !locked
        });
        drawTactileCanvasButton(ctx, BTN_FAKE, {
          id: 'btn_fake',
          label: 'TOLAK (PALSU!)',
          sub: '[D / →] TANGKAL',
          fill: '#991B1B',
          border: '#5E1111',
          bevel: '#E85D5D',
          iconId: 'stamp_fake',
          hovered: hoverBtn === 'fake' && !locked
        });
      },
      drawFg: (ctx, W) => {
        if (combo >= 2) {
          drawDiegeticComboMeter(ctx, W - 82, 22, combo);
        }
      }
    });

    rafId = requestAnimationFrame(tick);
  }

  const timerInt = setInterval(() => {
    if (ended) return;
    timeLeft--;
    if (timerEl) {
      timerEl.textContent = `${timeLeft}s`;
      if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
    }
    updateMinigameTimerBar(root, 'mge3-tbar', timeLeft, maxDuration, cfg.urgentSec);
    if (timeLeft <= 0) triggerOutcome(score >= cfg.minCorrectToWin);
  }, 1000);

  function endGame(won) {
    if (ended) return;
    ended = true;
    clearInterval(timerInt);
    clearTimeout(advanceTimeout);
    clearTimeout(finishTimeout);
    cancelAnimationFrame(rafId);
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('keydown', onKeyDown);
    }
    finish(won, { headline: won ? `Audit QRIS Akurat (${score}/${cases.length})! Penipu Gagal!` : `Kebobolan QRIS Palsu (${score}/${cases.length})!` });
  }

  updateMinigameTimerBar(root, 'mge3-tbar', timeLeft, maxDuration, cfg.urgentSec);
  advanceCase();
  rafId = requestAnimationFrame(tick);
}
