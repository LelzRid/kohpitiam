// HARI 6: AUDIT FORENSIK MEJA PEMBUKUAN — Heavily Detailed 3-Layer Pixel-Art Canvas (ASFTU × Stardew)

import { MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import { getArtImage, getMinigameArtImage, getPortraitUrl } from '../../render/pixelArtAtlas.js';
import {
  createGameFeelEngine,
  createThreeLayerScene,
  drawAgedLedgerPaperTexture,
  drawContactShadow,
  drawDiegeticComboMeter,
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
  spawnMinigameFloatPop,
  triggerStageShake,
  updateMinigameComboMeter,
  updateMinigameTimerBar
} from './shared.js';

const STAGE_W = 820;
const STAGE_H = 430;

// Left document (Sertifikat Asli 1998) & Right document (Surat Somasi Mafia Tanah)
const DOC_LEFT = { x: 28, y: 46, w: 360, h: 356 };
const DOC_RIGHT = { x: 432, y: 46, w: 360, h: 356 };

export function runDay6Audit(root, finish) {
  const cfg = MINIGAME_BALANCE.day6_audit;
  const maxDuration = cfg.durationSec;
  let timeLeft = maxDuration;
  let ended = false;
  let finishing = false;
  let rafId = 0;
  let finishTimeout = 0;
  let lastTs = 0;
  let elapsed = 0;

  const found = new Set();
  const totalSpots = cfg.targetSpots;
  let combo = 0;
  let hintSpotKey = null;

  // 8 interactive forensic inspection zones on the right Somasi paper (5 frauds + 3 decoys)
  const zones = [
    {
      id: 'stempel',
      isFraud: true,
      x: DOC_RIGHT.x + 18,
      y: DOC_RIGHT.y + 18,
      w: 266,
      h: 36,
      heading: 'BADAN PERTANAHAN NASIONEL',
      sub: 'SURAT SOMASI PENGOSONGAN RUKO',
      explain: 'Stempel instansi salah eja ("NASIONEL")!'
    },
    {
      id: 'reg',
      isFraud: true,
      x: DOC_RIGHT.x + 16,
      y: DOC_RIGHT.y + 82,
      w: 332,
      h: 32,
      label: 'No. Registrasi:',
      val: 'REG-0000-XXX',
      explain: 'Nomor registrasi fiktif (REG-0000-XXX)!'
    },
    {
      id: 'decoy_claim',
      isFraud: false,
      x: DOC_RIGHT.x + 16,
      y: DOC_RIGHT.y + 122,
      w: 332,
      h: 32,
      label: 'Pengklaim:',
      val: 'PT. Lelang Kilat Sejahtera'
    },
    {
      id: 'decoy_addr',
      isFraud: false,
      x: DOC_RIGHT.x + 16,
      y: DOC_RIGHT.y + 162,
      w: 332,
      h: 32,
      label: 'Alamat:',
      val: 'Jl. Pecinan Raya No. 18, Blok B'
    },
    {
      id: 'tgl',
      isFraud: true,
      x: DOC_RIGHT.x + 16,
      y: DOC_RIGHT.y + 202,
      w: 332,
      h: 32,
      label: 'Jatuh Tempo:',
      val: '31 Februari 2026',
      explain: 'Tanggal mustahil (31 Februari tidak ada di kalender)!'
    },
    {
      id: 'decoy_cmd',
      isFraud: false,
      x: DOC_RIGHT.x + 16,
      y: DOC_RIGHT.y + 242,
      w: 332,
      h: 32,
      label: 'Perintah:',
      val: 'Kosongkan ruko hari ini juga.'
    },
    {
      id: 'meterai',
      isFraud: true,
      x: DOC_RIGHT.x + 18,
      y: DOC_RIGHT.y + 286,
      w: 162,
      h: 50,
      isBox: true,
      val: 'MATERAI 10000\n(TH. 1995)',
      explain: 'Meterai palsu (Nominal 10000 tahun 1995 tidak ada)!'
    },
    {
      id: 'ttd',
      isFraud: true,
      x: DOC_RIGHT.x + 196,
      y: DOC_RIGHT.y + 286,
      w: 146,
      h: 50,
      isSign: true,
      label: 'Tanda Tangan:',
      val: 'B. Santoso',
      explain: 'Tanda tangan bukan milik Pak Hok (B. Santoso)!'
    }
  ];

  const mafiaReactions = [
    '"Cuma salah ketik dikit!"',
    '"Eh, itu typo staf kami..."',
    '"T-tunggu dulu, jangan buru-buru..."',
    '"WADUH KETAHUAN SEMUA!"',
    '"KABURRR!!"'
  ];

  // Pointer, magnifying glass, physical rubber stamp, smears, zoom & ambient flies state
  let mouse = { x: DOC_RIGHT.x + 140, y: DOC_RIGHT.y + 110, inside: false };
  let camZoom = 1.0;
  let impactFrameMs = 0;
  let impactAccent = '#E85D5D';
  let focusIdx = 0;
  let hoverZone = null;
  let mafiaMoodText = '"Sah nih, tenang aja!"';
  let mafiaShakeT = 0;
  let decoyFlash = { id: null, t: 0 };
  const stampSmears = []; // { x, y, life, maxLife, valid }
  const mugSteam = [];

  // Physical rubber stamp animation: idle -> windup -> slam -> hold -> lift
  const stampAnim = {
    active: false,
    x: DOC_RIGHT.x + 180,
    y: DOC_RIGHT.y + 160,
    phase: 0, // 0..1
    hitValid: true
  };

  // Lazy ambient flies buzzing near warm desk lamp
  const flies = [
    { cx: 410, cy: 52, rx: 46, ry: 18, spd: 2.1, phase: 0.4 },
    { cx: 520, cy: 76, rx: 32, ry: 14, spd: -1.7, phase: 2.3 }
  ];

  root.innerHTML = `
    <div class="mg-stage-shell mg-pixel-shell" id="mg6-stage">
      <div class="mg-header">
        <div>
          <span class="pixel-badge">MINIGAME HARI 6 • AUDIT FORENSIK MEJA PEMBUKUAN</span>
          <h2 style="margin-top:6px;display:flex;align-items:center;gap:8px;">
            ${renderMinigamePixelIcon('magnifier', '', 22)} Stempel ${totalSpots} Pemalsuan Mafia Tanah!
          </h2>
        </div>
        <div class="mg-timer-box">
          ${renderMinigameComboMeter('mg6-combo')}
          <button id="mg6-hint" class="btn btn-gold" style="padding:5px 10px;font-size:12px;">Sorot Petunjuk [H]</button>
          <span id="mg6-found" class="pixel-badge gold">TEMUAN: 0 / ${totalSpots}</span>
          <div id="mg6-timer" class="mg-timer">${timeLeft}s</div>
        </div>
      </div>
      ${renderMinigameTimerBar('mg6-tbar', 'gold')}

      <div class="mg-canvas-frame">
        <canvas id="mg6-canvas" class="mg-canvas mg-stage-canvas" width="${STAGE_W}" height="${STAGE_H}"></canvas>
      </div>

      <div class="mg-stage-footer">
        <img src="${getPortraitUrl('awen')}" class="mg-res-portrait" style="width:42px;height:42px;" alt="Awen" />
        <div id="mg6-note" class="mg-footer-msg">
          Gerakkan <strong>kaca pembesar</strong> di surat kanan, lalu klik untuk menjatuhkan <strong>stempel merah</strong> pada ${totalSpots} kejanggalan fatal!
        </div>
        <div class="mg-mafia-chip">
          <img src="${getPortraitUrl('mafia')}" class="mg-res-portrait" id="mafia-face" style="width:40px;height:40px;" alt="Mafia Tanah" />
          <span id="mafia-mood" class="mg-mafia-quote">${mafiaMoodText}</span>
        </div>
      </div>
    </div>
  `;

  const stageEl = root.querySelector('#mg6-stage');
  const canvas = root.querySelector('#mg6-canvas');
  const foundEl = root.querySelector('#mg6-found');
  const timerEl = root.querySelector('#mg6-timer');
  const noteEl = root.querySelector('#mg6-note');
  const mafiaFace = root.querySelector('#mafia-face');
  const mafiaMoodEl = root.querySelector('#mafia-mood');
  const hintBtn = root.querySelector('#mg6-hint');

  const scene = createThreeLayerScene(canvas, STAGE_W, STAGE_H, 'morning');
  const feel = createGameFeelEngine();

  function triggerHint() {
    if (ended || finishing) return;
    const unfound = zones.find((z) => z.isFraud && !found.has(z.id));
    if (!unfound) return;
    hintSpotKey = unfound.id;
    focusIdx = zones.indexOf(unfound);
    sfx.click();
    sfx.mgWhoosh(1);
    feel.spawnParticles(unfound.x + unfound.w / 2, unfound.y + unfound.h / 2, 'spark', 10);
    if (noteEl) {
      noteEl.innerHTML = `<strong class="text-warn">Stabilo kuning menyorot 1 kejanggalan di surat kanan — klik untuk mencap!</strong>`;
    }
  }

  hintBtn.onclick = triggerHint;

  function inspectZone(zone) {
    if (!zone || ended || finishing) return;
    const cx = zone.x + zone.w / 2;
    const cy = zone.y + zone.h / 2;

    if (!zone.isFraud) {
      combo = 0;
      updateMinigameComboMeter(root, 'mg6-combo', combo);
      decoyFlash = { id: zone.id, t: 0.42 };
      stampAnim.active = true;
      stampAnim.x = cx;
      stampAnim.y = cy;
      stampAnim.phase = 0;
      stampAnim.hitValid = false;

      sfx.mgBuzz();
      feel.triggerDirectionalShake(8, 2, 0.2);
      feel.spawnParticles(cx, cy, 'bad', 8);
      feel.spawnFloatNumber(cx, cy - 12, 'BARIS NORMAL!', '#FFB0B0', { size: 13 });
      triggerStageShake(stageEl, 'soft');
      spawnMinigameFloatPop(stageEl, 'BUKAN KEJANGGALAN!', 'bad');
      mafiaMoodText = '"Haha! Salah tunjuk, tuh!"';
      if (mafiaMoodEl) mafiaMoodEl.textContent = mafiaMoodText;
      if (noteEl) {
        noteEl.innerHTML = `<strong class="text-danger">Baris itu normal! Bandingkan ejaan instansi, nomor registrasi, tanggal, meterai, dan tanda tangan.</strong>`;
      }
      return;
    }

    if (found.has(zone.id)) return;

    const slamStamp = () => {
      if (ended || finishing || found.has(zone.id)) return;
      found.add(zone.id);
      if (hintSpotKey === zone.id) hintSpotKey = null;
      combo++;
      updateMinigameComboMeter(root, 'mg6-combo', combo);

      stampAnim.active = true;
      stampAnim.x = cx;
      stampAnim.y = cy;
      stampAnim.phase = 0.25;
      stampAnim.hitValid = true;
      mafiaShakeT = 0.45;

      // Tactile heavy rubber stamp impact: hitstop + downward shake + vertical smear + red ink-dust burst!
      sfx.stamp();
      sfx.mgCombo(combo);
      feel.triggerHitstop(70);
      feel.triggerDirectionalShake(0, 7, 0.22);
      feel.triggerSquash(`stamp_${zone.id}`, 1.32, 0.72, 0.28);
      stampSmears.push({ x: cx, y: cy, life: 0.24, maxLife: 0.24, valid: true });
      if (combo >= 3 || found.size >= totalSpots) {
        impactFrameMs = found.size >= totalSpots ? 70 : 52;
        impactAccent = found.size >= totalSpots ? '#FFD166' : '#E85D5D';
      }
      feel.spawnParticles(cx, cy, 'bad', 14);
      feel.spawnParticles(cx, cy, 'paper', 9);
      feel.spawnFloatNumber(cx, cy - 14, `PALSU! (${found.size}/${totalSpots})`, '#FFF1C9', { size: 15 });
      triggerStageShake(stageEl, 'soft');
      spawnMinigameFloatPop(stageEl, `PALSU! (${found.size}/${totalSpots})`, 'good');

      if (foundEl) foundEl.textContent = `TEMUAN: ${found.size} / ${totalSpots}`;
      if (noteEl) noteEl.innerHTML = `<strong class="text-good">TERCAP PALSU! ${zone.explain}</strong>`;
      mafiaMoodText = mafiaReactions[Math.min(found.size - 1, mafiaReactions.length - 1)];
      if (mafiaMoodEl) mafiaMoodEl.textContent = mafiaMoodText;

      if (mafiaFace && mafiaFace.classList) {
        mafiaFace.classList.remove('mg-hit-shake');
        void mafiaFace.offsetWidth;
        mafiaFace.classList.add('mg-hit-shake');
      }

      if (canvas && canvas.dataset) {
        canvas.dataset.found = String(found.size);
      }

      if (found.size >= totalSpots) {
        finishing = true;
        clearInterval(timerInterval);
        sfx.mgSuccess(2);
        sfx.mgWhoosh(1);
        feel.spawnParticles(DOC_RIGHT.x + DOC_RIGHT.w / 2, DOC_RIGHT.y + 140, 'spark', 24);
        showMinigameOutcomeBanner(
          stageEl,
          true,
          `${totalSpots}/${totalSpots} PEMALSUAN TERBONGKAR!`,
          'Mafia Tanah panik dan bukti lengkap diserahkan!'
        );
        finishTimeout = setTimeout(() => endGame(true), 780);
      }
    };

    // Short 48ms anticipation lift before rubber stamp slams down
    stampAnim.active = true;
    stampAnim.x = cx;
    stampAnim.y = cy;
    stampAnim.phase = 0;
    stampAnim.hitValid = true;
    feel.scheduleAnticipation(48, slamStamp);
    if (typeof window === 'undefined' || !window.requestAnimationFrame) slamStamp();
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

  function findZoneAt(mx, my) {
    return zones.find((z) => mx >= z.x && mx <= z.x + z.w && my >= z.y && my <= z.y + z.h) || null;
  }

  function triggerTimeoutLoss() {
    if (ended || finishing) return;
    finishing = true;
    clearInterval(timerInterval);
    sfx.mgBuzz();
    feel.triggerDirectionalShake(10, 4, 0.28);
    triggerStageShake(stageEl, 'hard');
    showMinigameOutcomeBanner(stageEl, false, 'AUDIT TERLAMBAT!', 'Mafia Tanah keburu memblokade ruko!');
    finishTimeout = setTimeout(() => endGame(false), 620);
  }

  if (canvas) {
    canvas.onpointermove = (e) => {
      const pt = getLogicalPoint(e);
      if (!pt) return;
      mouse = { x: pt.x, y: pt.y, inside: true };
      hoverZone = findZoneAt(pt.x, pt.y);
      if (hoverZone) focusIdx = zones.indexOf(hoverZone);
    };
    canvas.onpointerleave = () => {
      mouse.inside = false;
      hoverZone = null;
    };
    canvas.onpointerdown = (e) => {
      if (ended || finishing) return;
      const pt = getLogicalPoint(e);
      if (!pt) return;
      mouse = { x: pt.x, y: pt.y, inside: true };
      const z = findZoneAt(pt.x, pt.y);
      if (z) inspectZone(z);
    };
    // Expose clean test hook on canvas for deterministic automated verification
    canvas._day6InspectZoneById = (id) => {
      const z = zones.find((item) => item.id === id);
      if (z) inspectZone(z);
    };
    canvas._day6Zones = zones;
    canvas._day6Expire = () => {
      timeLeft = 0;
      triggerTimeoutLoss();
    };
  }

  const onKeyDown = (e) => {
    if (ended || finishing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'Tab') {
      e.preventDefault();
      focusIdx = (focusIdx + 1) % zones.length;
      const z = zones[focusIdx];
      mouse = { x: z.x + z.w / 2, y: z.y + z.h / 2, inside: true };
      hoverZone = z;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      focusIdx = (focusIdx + zones.length - 1) % zones.length;
      const z = zones[focusIdx];
      mouse = { x: z.x + z.w / 2, y: z.y + z.h / 2, inside: true };
      hoverZone = z;
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      inspectZone(zones[focusIdx]);
    } else if (e.key === 'h' || e.key === 'H') {
      e.preventDefault();
      triggerHint();
    }
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKeyDown);
  }

  // ============================================================
  // PIXEL-ART DESK PROPS, DOCUMENTS, STAMP & MAGNIFIER RENDERERS
  // ============================================================

  function drawWaxSealPixel(ctx, cx, cy, valid) {
    const ix = snapPx(cx);
    const iy = snapPx(cy);
    ctx.save();
    // Ribbon tails
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(ix - 9, iy + 11, 7, 13);
    ctx.fillRect(ix + 2, iy + 11, 7, 13);
    ctx.fillStyle = valid ? '#1A5A43' : '#7E1D1D';
    ctx.fillRect(ix - 8, iy + 12, 5, 11);
    ctx.fillRect(ix + 3, iy + 12, 5, 11);

    // Circular wax medallion
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.beginPath();
    ctx.arc(ix, iy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = valid ? '#246E54' : '#B91C1C';
    ctx.beginPath();
    ctx.arc(ix, iy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = valid ? '#F5B841' : '#FCA5A5';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(ix, iy, 10, 0, Math.PI * 2);
    ctx.stroke();

    drawMinigamePixelIcon(ctx, valid ? 'stamp_ok' : 'stamp_fake', ix, iy, 12);
    ctx.restore();
  }

  function drawLeftAuthenticDoc(ctx) {
    const d = DOC_LEFT;
    // Contact shadow & crisp aged ledger paper
    ctx.fillStyle = WARM_OUTLINE.shadowWarm;
    ctx.fillRect(d.x + 5, d.y + 6, d.w, d.h);
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(d.x - 2, d.y - 2, d.w + 4, d.h + 4);
    drawAgedLedgerPaperTexture(ctx, d.x, d.y, d.w, d.h, { base: '#F6EBD2', edge: '#DFC79A', rowH: 38 });
    ctx.strokeStyle = '#2E7D63';
    ctx.lineWidth = 2;
    ctx.strokeRect(d.x + 4, d.y + 4, d.w - 8, d.h - 8);

    // Ribbon tag at top
    ctx.fillStyle = '#246E54';
    ctx.fillRect(d.x + 12, d.y - 12, 166, 20);
    ctx.strokeStyle = '#52B788';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(d.x + 12, d.y - 12, 166, 20);
    ctx.fillStyle = '#FFF9EB';
    ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('AKTA ASLI (1998)', d.x + 22, d.y + 2);

    drawWaxSealPixel(ctx, d.x + d.w - 30, d.y + 30, true);

    // Header
    ctx.fillStyle = '#24140B';
    ctx.font = '800 13px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText('BADAN PERTANAHAN NASIONAL', d.x + 20, d.y + 34);
    ctx.fillStyle = '#5C3A21';
    ctx.font = '700 11px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('SERTIFIKAT HAK SEWA RUKO SAH', d.x + 20, d.y + 52);

    ctx.fillStyle = 'rgba(92, 58, 33, 0.35)';
    ctx.fillRect(d.x + 18, d.y + 62, d.w - 36, 2);

    const rows = [
      ['No. Registrasi:', 'REG-1998-HS04'],
      ['Pemilik Sah:', 'Tuan Hok Seng (Kopitiam)'],
      ['Alamat:', 'Jl. Pecinan Raya No. 18, Blok B'],
      ['Berlaku Hingga:', '28 Februari 2030'],
      ['Status Hukum:', 'NIHIL / SAH SECARA HUKUM']
    ];

    rows.forEach(([lbl, val], i) => {
      const ry = d.y + 98 + i * 38;
      ctx.fillStyle = '#6B4E37';
      ctx.font = '700 11px "Space Grotesk", "Segoe UI", sans-serif';
      ctx.fillText(lbl, d.x + 20, ry);
      ctx.fillStyle = '#24140B';
      ctx.font = '800 12.5px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(val, d.x + 126, ry);
    });

    // Authentic 1998 Meterai box
    ctx.fillStyle = '#E4F2E9';
    ctx.fillRect(d.x + 20, d.y + 286, 152, 48);
    ctx.strokeStyle = '#1E6B52';
    ctx.lineWidth = 2;
    ctx.strokeRect(d.x + 20, d.y + 286, 152, 48);
    ctx.fillStyle = '#1E5C48';
    ctx.font = '800 11.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('METERAI 6000', d.x + 96, d.y + 306);
    ctx.fillText('(TH. 1998)', d.x + 96, d.y + 324);

    // Authentic signature
    ctx.textAlign = 'right';
    ctx.fillStyle = '#6B4E37';
    ctx.font = '700 11px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText('Tanda Tangan Pemilik:', d.x + d.w - 22, d.y + 300);
    ctx.fillStyle = '#1E3A5F';
    ctx.font = 'italic 800 19px Georgia, serif';
    ctx.fillText('Hok Seng', d.x + d.w - 22, d.y + 328);
    ctx.textAlign = 'left';
  }

  function drawRightSomasiDoc(ctx, t) {
    const d = DOC_RIGHT;
    // Contact shadow & slightly worn/crumpled Somasi paper
    ctx.fillStyle = WARM_OUTLINE.shadowWarm;
    ctx.fillRect(d.x + 6, d.y + 7, d.w, d.h);
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(d.x - 2, d.y - 2, d.w + 4, d.h + 4);
    drawAgedLedgerPaperTexture(ctx, d.x, d.y, d.w, d.h, {
      base: '#F1E2C0',
      edge: '#D4B684',
      marginLine: 'rgba(185, 28, 28, 0.3)',
      rowH: 40
    });

    // Crumpled diagonal paper fold crease lines + dog-ear corner
    ctx.strokeStyle = 'rgba(122, 74, 40, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(d.x + 4, d.y + 115);
    ctx.lineTo(d.x + 128, d.y + 4);
    ctx.moveTo(d.x + 210, d.y + d.h - 4);
    ctx.lineTo(d.x + d.w - 4, d.y + 240);
    ctx.stroke();

    // Dog-ear folded corner bottom-right
    ctx.fillStyle = '#D4B684';
    ctx.beginPath();
    ctx.moveTo(d.x + d.w - 22, d.y + d.h);
    ctx.lineTo(d.x + d.w, d.y + d.h - 22);
    ctx.lineTo(d.x + d.w - 22, d.y + d.h - 22);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#B91C1C';
    ctx.lineWidth = 2;
    ctx.strokeRect(d.x + 4, d.y + 4, d.w - 8, d.h - 8);

    // Top warning ribbon tag
    ctx.fillStyle = '#8C2323';
    ctx.fillRect(d.x + 12, d.y - 12, 206, 20);
    ctx.strokeStyle = '#F29494';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(d.x + 12, d.y - 12, 206, 20);
    ctx.fillStyle = '#FFF5F5';
    ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SURAT SOMASI (KLIK CAP!)', d.x + 20, d.y + 2);

    drawWaxSealPixel(ctx, d.x + d.w - 30, d.y + 30, false);

    // Draw all 8 interactive zones with pixel stabilo highlight & permanent red stamp marks
    zones.forEach((z, idx) => {
      const isHovered = hoverZone === z || (!mouse.inside && focusIdx === idx);
      const isHinted = hintSpotKey === z.id && !found.has(z.id);
      const isFound = found.has(z.id);
      const isDecoyBad = decoyFlash.id === z.id && decoyFlash.t > 0;

      // Yellow pixel stabilo highlight when inspected or hinted
      if (isHovered && !isFound) {
        ctx.fillStyle = 'rgba(255, 224, 102, 0.42)';
        ctx.fillRect(z.x, z.y, z.w, z.h);
        ctx.strokeStyle = '#D9A441';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(z.x, z.y, z.w, z.h);
      } else if (isHinted) {
        const pulse = 0.28 + Math.abs(Math.sin(t * 7)) * 0.35;
        ctx.fillStyle = `rgba(255, 214, 70, ${pulse.toFixed(2)})`;
        ctx.fillRect(z.x, z.y, z.w, z.h);
        ctx.strokeStyle = '#F5B841';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(z.x, z.y, z.w, z.h);
      }

      if (isDecoyBad) {
        ctx.fillStyle = `rgba(220, 38, 38, ${(decoyFlash.t * 0.65).toFixed(2)})`;
        ctx.fillRect(z.x, z.y, z.w, z.h);
      }

      if (isFound) {
        ctx.fillStyle = 'rgba(201, 59, 59, 0.14)';
        ctx.fillRect(z.x, z.y, z.w, z.h);
      }

      // Render crisp text content for each zone type
      ctx.textAlign = 'left';
      if (z.heading) {
        ctx.fillStyle = '#24140B';
        ctx.font = '800 13px "Space Grotesk", "Segoe UI", sans-serif';
        ctx.fillText(z.heading, z.x + 4, z.y + 16);
        ctx.fillStyle = '#7A2E1B';
        ctx.font = '700 11px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(z.sub, z.x + 4, z.y + 32);
      } else if (z.isBox) {
        ctx.fillStyle = '#FDECEC';
        ctx.fillRect(z.x, z.y, z.w, z.h);
        ctx.strokeStyle = '#A81C1C';
        ctx.lineWidth = 2;
        ctx.strokeRect(z.x, z.y, z.w, z.h);
        ctx.fillStyle = '#8C1D1D';
        ctx.font = '800 11.5px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('MATERAI 10000', z.x + z.w / 2, z.y + 20);
        ctx.fillText('(TH. 1995)', z.x + z.w / 2, z.y + 38);
        ctx.textAlign = 'left';
      } else if (z.isSign) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#6B4E37';
        ctx.font = '700 11px "Space Grotesk", "Segoe UI", sans-serif';
        ctx.fillText(z.label, z.x + z.w - 6, z.y + 15);
        ctx.fillStyle = '#3B1E1E';
        ctx.font = 'italic 800 19px Georgia, serif';
        ctx.fillText(z.val, z.x + z.w - 6, z.y + 42);
        ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = '#6B4E37';
        ctx.font = '700 11px "Space Grotesk", "Segoe UI", sans-serif';
        ctx.fillText(z.label, z.x + 4, z.y + 20);
        ctx.fillStyle = '#24140B';
        ctx.font = '800 12px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(z.val, z.x + 102, z.y + 20);
      }

      // Permanent tilted red rubber stamp mark ("PALSU!") with squash-stretch impact!
      if (isFound) {
        const sq = feel.sampleSquash(`stamp_${z.id}`);
        const sx = snapPx(z.x + z.w - 44);
        const sy = snapPx(z.y + z.h / 2);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(-0.16);
        ctx.scale(sq.sx, sq.sy);
        ctx.fillStyle = 'rgba(185, 28, 28, 0.92)';
        ctx.fillRect(-34, -12, 68, 24);
        ctx.strokeStyle = '#FECACA';
        ctx.lineWidth = 2;
        ctx.strokeRect(-32, -10, 64, 20);
        ctx.fillStyle = '#FFF5F5';
        ctx.font = '800 11.5px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PALSU!', 0, 4);
        ctx.restore();
      }
    });
  }

  function drawDeskProps(ctx, t) {
    // 1. 3-Tone Warm Brass Banker Desk Lamp Housing + Pull Chain at top center
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(358, 0, 104, 28);
    ctx.fillStyle = '#184A39';
    ctx.fillRect(362, 2, 96, 20);
    ctx.fillStyle = '#246E54';
    ctx.fillRect(364, 3, 92, 12);
    ctx.fillStyle = '#6AD1A3';
    ctx.fillRect(368, 4, 84, 4);
    ctx.fillStyle = '#D9A441';
    ctx.fillRect(358, 2, 4, 20);
    ctx.fillRect(458, 2, 4, 20);
    ctx.fillStyle = '#FFF1A6';
    ctx.fillRect(374, 21, 72, 5);
    // Tiny dangling brass pull-chain
    const chainSway = snapPx(Math.sin(t * 2.2) * 1.5);
    ctx.fillStyle = '#D9A441';
    ctx.fillRect(452 + chainSway, 22, 2, 14);
    ctx.fillRect(451 + chainSway, 34, 4, 4);

    // 2. 3-Tone Steaming Kopitiam Mug + Saucer + Handle on upper-left wooden corner
    drawContactShadow(ctx, 20, 26, 18, 7, 'morning');
    // Ceramic saucer
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(2, 18, 34, 14);
    ctx.fillStyle = '#E8D5AE';
    ctx.fillRect(4, 20, 30, 10);
    // Mug handle & 3-tone cup body
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(26, 12, 7, 10);
    ctx.fillRect(6, 6, 22, 22);
    ctx.fillStyle = '#F6EBD2';
    ctx.fillRect(8, 8, 18, 18);
    ctx.fillStyle = '#DFC79A';
    ctx.fillRect(19, 8, 7, 18);
    ctx.fillStyle = '#3B1E10';
    ctx.fillRect(10, 10, 14, 9);
    ctx.fillStyle = '#7A4A28';
    ctx.fillRect(12, 11, 6, 3);
    // Multi-puff rising coffee steam
    for (const sp of mugSteam) {
      ctx.fillStyle = `rgba(255, 248, 232, ${(sp.life * 0.55).toFixed(2)})`;
      const sz = snapPx(2 + (1 - sp.life) * 3);
      ctx.fillRect(snapPx(sp.x), snapPx(sp.y), sz, sz);
    }

    // 3. Brass Fountain Pen resting vertically between documents
    drawContactShadow(ctx, 412, 220, 5, 42, 'morning');
    ctx.fillStyle = WARM_OUTLINE.primary;
    ctx.fillRect(407, 174, 8, 82);
    ctx.fillStyle = '#1E3A5F';
    ctx.fillRect(409, 178, 4, 62);
    ctx.fillStyle = '#4EA8DE';
    ctx.fillRect(409, 178, 2, 58);
    ctx.fillStyle = '#D9A441';
    ctx.fillRect(408, 204, 6, 4);
    ctx.fillRect(409, 240, 4, 12);

    // 4. 3-Tone Red Ink Pad Box resting at bottom-center between documents
    drawContactShadow(ctx, 410, 412, 24, 6, 'morning');
    drawWarmPixelFrame(ctx, 392, 386, 36, 28, { fill: '#7E1D1D', bevel: '#D9A441', shadow: false });
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(398, 392, 24, 16);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(399, 393, 18, 4);
  }

  function drawPhysicalRubberStamp(ctx) {
    if (!stampAnim.active) return;
    const optStamp = getMinigameArtImage('day6_audit', 'stamp') || getArtImage('mg_prop_day6_rubber_stamp');
    // Phase 0..0.24 = anticipation lift up, 0.25..0.55 = slammed down on paper, 0.56..1.0 = lift away
    let liftY = 0;
    let tilt = 0;
    let alpha = 1;
    if (stampAnim.phase < 0.25) {
      const p = stampAnim.phase / 0.25;
      liftY = -44 + p * 8;
      tilt = -0.18 * (1 - p);
    } else if (stampAnim.phase < 0.58) {
      liftY = stampAnim.hitValid ? 0 : -12;
      tilt = stampAnim.hitValid ? 0.04 : 0.26;
    } else {
      const p = (stampAnim.phase - 0.58) / 0.42;
      liftY = -p * 52;
      alpha = 1 - p;
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const sx = snapPx(stampAnim.x);
    const sy = snapPx(stampAnim.y + liftY);
    drawContactShadow(ctx, sx, snapPx(stampAnim.y + 8), Math.max(10, 26 - Math.abs(liftY) * 0.25), 6, 'morning');

    ctx.translate(sx, sy);
    ctx.rotate(tilt);

    if (optStamp) {
      ctx.drawImage(optStamp, -32, -52, 64, 64);
    } else {
      // Turned Stardew teak wooden handle + crimson rubber base
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-10, -48, 20, 20);
      ctx.fillRect(-6, -30, 12, 16);
      ctx.fillRect(-26, -16, 52, 18);
      // Knob
      ctx.fillStyle = '#A86E3E';
      ctx.fillRect(-8, -46, 16, 16);
      ctx.fillStyle = '#D9A441';
      ctx.fillRect(-6, -44, 6, 6);
      // Neck
      ctx.fillStyle = '#7A4A28';
      ctx.fillRect(-4, -28, 8, 14);
      // Wooden stamp mount + brass trim
      ctx.fillStyle = '#6B3F24';
      ctx.fillRect(-24, -14, 48, 10);
      ctx.fillStyle = '#D9A441';
      ctx.fillRect(-24, -14, 48, 2);
      // Red rubber bottom plate
      ctx.fillStyle = '#C93B3B';
      ctx.fillRect(-24, -4, 48, 4);
    }
    ctx.restore();
  }

  function drawPixelMagnifier(ctx, mx, my) {
    const ix = snapPx(mx);
    const iy = snapPx(my);
    ctx.save();
    // Wooden handle angled bottom-right
    ctx.strokeStyle = WARM_OUTLINE.primary;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ix + 16, iy + 16);
    ctx.lineTo(ix + 34, iy + 34);
    ctx.stroke();

    ctx.strokeStyle = '#8C5128';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(ix + 16, iy + 16);
    ctx.lineTo(ix + 34, iy + 34);
    ctx.stroke();

    // Lens warm glass tint + crisp brass rim
    ctx.fillStyle = 'rgba(255, 248, 214, 0.16)';
    ctx.beginPath();
    ctx.arc(ix, iy, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = WARM_OUTLINE.primary;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(ix, iy, 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#E6B245';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ix, iy, 22, 0, Math.PI * 2);
    ctx.stroke();

    // Specular pixel glint inside lens
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(ix - 12, iy - 12, 6, 3);
    ctx.fillRect(ix - 14, iy - 9, 3, 5);
    ctx.restore();
  }

  function drawCeilingFanAndFlies(ctx, W, H, t) {
    const px = ((mouse.x / W) - 0.5) * -12;
    const py = ((mouse.y / H) - 0.5) * -6;
    const optFg = getMinigameArtImage('day6_audit', 'fg');
    if (optFg) {
      ctx.drawImage(optFg, snapPx(px), snapPx(py), W, H);
    } else {
      // Subtle foreground cursor-parallax wooden shelf edge silhouettes at far top corners
      ctx.save();
      ctx.translate(snapPx(px), snapPx(py));
      ctx.fillStyle = 'rgba(34, 18, 12, 0.42)';
      ctx.fillRect(-10, -8, 18, H + 16);
      ctx.fillRect(W - 8, -8, 18, H + 16);
      ctx.restore();
    }

    // 1. Slowly rotating ceiling fan shadow sweeping across the warm desk
    ctx.save();
    ctx.translate(W * 0.52 + snapPx(px * 0.4), H * 0.42 + snapPx(py * 0.4));
    ctx.rotate(t * 0.55);
    ctx.fillStyle = 'rgba(30, 18, 12, 0.08)';
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.fillRect(-18, 24, 36, 340);
    }
    ctx.restore();

    // 2. Tiny lazy pixel flies orbiting near warm yellow desk lamp
    for (const f of flies) {
      const fx = snapPx(f.cx + Math.cos(t * f.spd + f.phase) * f.rx);
      const fy = snapPx(f.cy + Math.sin(t * f.spd * 1.6 + f.phase) * f.ry);
      const wingUp = Math.sin(t * 42 + f.phase) > 0;
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(fx, fy, 3, 2);
      ctx.fillStyle = 'rgba(255, 248, 230, 0.65)';
      ctx.fillRect(fx, wingUp ? fy - 2 : fy + 2, 2, 1);
    }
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

    if (decoyFlash.t > 0) decoyFlash.t = Math.max(0, decoyFlash.t - rawDt);
    if (mafiaShakeT > 0) mafiaShakeT = Math.max(0, mafiaShakeT - rawDt);
    if (impactFrameMs > 0) impactFrameMs = Math.max(0, impactFrameMs - rawDt * 1000);

    // Smooth camera zoom when combo >= 3 or timeLeft < 10s
    const targetZoom = combo >= 3 || timeLeft < 10 ? 1.042 : 1.0;
    camZoom += (targetZoom - camZoom) * Math.min(1, rawDt * 5.0);

    // Update stamp slam smears & rising coffee steam
    for (let i = stampSmears.length - 1; i >= 0; i--) {
      stampSmears[i].life -= rawDt;
      if (stampSmears[i].life <= 0) stampSmears.splice(i, 1);
    }
    if (Math.random() < simDt * 5) {
      mugSteam.push({ x: 14 + Math.random() * 8, y: 10, vx: 2 + Math.random() * 4, vy: -14 - Math.random() * 6, life: 1 });
    }
    for (let i = mugSteam.length - 1; i >= 0; i--) {
      const p = mugSteam[i];
      p.life -= simDt * 1.1;
      p.x += p.vx * simDt;
      p.y += p.vy * simDt;
      if (p.life <= 0) mugSteam.splice(i, 1);
    }

    if (stampAnim.active) {
      stampAnim.phase += rawDt * 2.1;
      if (stampAnim.phase >= 1) stampAnim.active = false;
    }

    const criticalIntensity = timeLeft <= cfg.urgentSec ? 1 - Math.max(0, timeLeft) / Math.max(1, cfg.urgentSec) : 0;

    scene.render(elapsed, {
      feel,
      atmosphere: {
        dust: true,
        steam: false,
        lanterns: [
          { x: 410, y: 42, r: 230, color: 'rgba(255, 214, 118, 0.32)', phase: 0 }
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
        const optBg = getMinigameArtImage('day6_audit', 'bg') || getArtImage('mg_bg_day6_ledger_desk');
        if (optBg) {
          ctx.drawImage(optBg, 0, 0, W, H);
          ctx.restore();
          return;
        }
        const cached = cache.getOrBake('day6_ledger_desk_bg', W, H, (octx, ow, oh) => {
          drawWoodGrainTexture(octx, 0, 0, ow, oh, { base: '#5E361E', dark: '#3D2112', light: '#7D4C2C', plankH: 26 });
          // Warm dark table vignette around corners via ordered dithering
          drawOrderedDither(octx, 0, 0, ow, 32, WARM_OUTLINE.primary, 0.32, 2);
          drawOrderedDither(octx, 0, oh - 26, ow, 26, WARM_OUTLINE.primary, 0.36, 2);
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
        drawDeskProps(ctx, t);
        drawLeftAuthenticDoc(ctx);
        drawRightSomasiDoc(ctx, t);
        // Vertical rubber-stamp slam smears & crimson ink burst ring
        for (const sm of stampSmears) {
          const r = Math.max(0, sm.life / sm.maxLife);
          ctx.save();
          ctx.globalAlpha = r * 0.85;
          ctx.fillStyle = 'rgba(255, 241, 201, 0.72)';
          ctx.fillRect(snapPx(sm.x - 18), snapPx(sm.y - 44 * r), 36, snapPx(44 * r));
          ctx.strokeStyle = '#C93B3B';
          ctx.lineWidth = 4 * r;
          ctx.beginPath();
          ctx.arc(snapPx(sm.x), snapPx(sm.y), 16 + (1 - r) * 32, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        drawPhysicalRubberStamp(ctx);
        ctx.restore();
      },
      drawFg: (ctx, W, H, t) => {
        drawCeilingFanAndFlies(ctx, W, H, t);
        if (mouse.inside && !finishing) {
          drawPixelMagnifier(ctx, mouse.x, mouse.y);
        }
        if (combo >= 2) {
          drawDiegeticComboMeter(ctx, 410, 366, combo);
        }
        // Warm monochrome-accent impact frame on combo >= 3 or 5/5 forensic win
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
    updateMinigameTimerBar(root, 'mg6-tbar', timeLeft, maxDuration, cfg.urgentSec);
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

  updateMinigameTimerBar(root, 'mg6-tbar', timeLeft, maxDuration, cfg.urgentSec);
  rafId = requestAnimationFrame(tick);
}
