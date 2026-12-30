// HARI 3: DUEL & HAJAR KLAIM ORMAS — Hi-Bit 3-Layer Golden Hour Pixel Art Stage, Smear Gavel, Impact Frame & Diegetic Dossier

import { MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import { formatRp } from '../../engine/state.js';
import { getArtImage, getMinigameArtImage, getPortraitUrl } from '../../render/pixelArtAtlas.js';
import { drawCustomFullBodySprite } from '../../render/spriteSheetEngine.js';
import { drawAnimeCutIn, drawAnimeSpeedLines, drawTeamRocketTwinkle } from '../../render/animeFx.js';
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
  drawComicStarburst,
  drawOrbitingStars,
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
const STAGE_H = 216;

export function runDay3Ormas(root, finish) {
  const cfg = MINIGAME_BALANCE.day3_ormas;
  const maxDuration = cfg.durationSec;
  let timeLeft = maxDuration;
  let ended = false;
  let finishing = false;
  let finishTimeout = 0;
  let rafId = 0;
  let lastTs = 0;
  let elapsed = 0;
  let combo = 0;

  const items = [
    { id: 'keamanan', label: 'Iuran Keamanan Kawasan', amount: 500000, cleared: false },
    { id: 'jalan', label: 'Biaya Koordinasi Jalan', amount: 300000, cleared: false },
    { id: 'bersih', label: 'Dana Pembinaan Kebersihan', amount: 250000, cleared: false },
    { id: 'rokok', label: 'Uang Rokok & Stempel', amount: 150000, cleared: false }
  ];
  const totalClaimInitial = items.reduce((a, b) => a + b.amount, 0);

  // Neutral legal evidence cards — zero answer leaks or direct matching hints
  const args = shuffleCards([
    {
      matchId: 'bersih',
      iconId: 'journal',
      title: 'Kwitansi Retribusi TPS Kelurahan',
      desc: 'Bukti lunas layanan pengangkutan sampah & sanitasi pasar resmi bulan berjalan.'
    },
    {
      matchId: 'keamanan',
      iconId: 'stamp_ok',
      title: 'NIB & Jadwal Siskamling RW 04',
      desc: 'Legalitas usaha mikro serta kontribusi pos jaga malam resmi bersama pengurus lingkungan.'
    },
    {
      matchId: 'rokok',
      iconId: 'chart',
      title: 'Buku Besar Kas & Standar Audit Nota',
      desc: 'Aturan akuntansi kedai: setiap kas keluar wajib disertai faktur/kwitansi resmi.'
    },
    {
      matchId: 'jalan',
      iconId: 'gavel',
      title: 'Perda Ketertiban Umum & Akses Fasum',
      desc: 'Regulasi daerah bahwa trotoar dan jalur lintas umum bebas pungutan pribadi.'
    }
  ]);

  let selectedId = items[0].id;

  // Dynamic camera zoom, cursor parallax, warm impact frame & battle state
  let mouse = { x: STAGE_W / 2, y: STAGE_H / 2, inside: false };
  let camZoom = 1.0;
  let impactFrameMs = 0;
  let impactAccent = '#F5B841';
  let glassesGlintT = 0;
  let hitCount = 0;

  const battle = {
    awenDash: 0,
    awenWindup: 0,
    ormasHitTimer: 0,
    ormasRecoilX: 0,
    ormasKo: false,
    ormasKoTime: 0,
    ormasFlyX: 0,
    ormasFlyY: 0,
    ormasSpin: 0,
    cutIn: null, // { elapsed, duration, title }
    ormasShout: 'Bayar Rp1,2jt dek! Jangan pelit!',
    awenShout: 'Cek berkas hukumku!',
    projectile: null, // { x, y, startX, targetX, dmg, isFinal }
    smearTrails: [], // { x1, y1, x2, y2, life, maxLife, color }
    impacts: [], // { x, y, text, life, maxLife, big }
    steamPuffs: []
  };

  const hitShouts = [
    'ADUH! SAKIT PASALNYA!',
    'AMPUN BANG, JANGAN PAKE DATA!',
    'WADUH KENA STEMPEL!',
    'AMPUN KABURRR!'
  ];

  root.innerHTML = `
    <div class="mg-stage-shell mg-pixel-shell" id="mg3-stage">
      <div class="mg-header">
        <div>
          <span class="pixel-badge danger">MINIGAME HARI 3 • SORE GOLDEN HOUR • DUEL ANTI-PUNGLI</span>
          <h2 style="margin-top:6px;display:flex;align-items:center;gap:8px;">
            ${renderMinigamePixelIcon('gavel', '', 22)} Patahkan Proposal Fiktif Ormas dengan Bukti Hukum!
          </h2>
        </div>
        <div class="mg-timer-box">
          ${renderMinigameComboMeter('mg3-combo')}
          <span id="mg3-total" class="pixel-badge danger">KLAIM: ${formatRp(totalClaimInitial)}</span>
          <div id="mg3-timer" class="mg-timer">${timeLeft}s</div>
        </div>
      </div>
      ${renderMinigameTimerBar('mg3-tbar', 'gold')}

      <div class="mg-canvas-frame" style="margin-bottom:10px;">
        <canvas id="mg3-battle-canvas" class="mg-canvas mg-stage-canvas" width="${STAGE_W}" height="${STAGE_H}"></canvas>
      </div>

      <div class="ormas-layout">
        <div class="paper-sheet" id="mg3-proposal-board">
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;border-bottom:2px solid #5c3a21;padding-bottom:6px;margin-bottom:8px;">
            ${renderMinigamePixelIcon('journal', '', 16)}
            <strong>PROPOSAL DANA ORMAS</strong>
          </div>
          <div id="ormas-items"></div>
          <div style="margin-top:8px;display:flex;justify-content:space-between;font-weight:700;font-size:14px;border-top:1px dashed #8a6a44;padding-top:6px;">
            <span>SISA TAGIHAN:</span>
            <span id="ormas-sum" class="mono">${formatRp(totalClaimInitial)}</span>
          </div>
          <div id="mg3-legal-dossier" style="margin-top:9px;padding:8px 10px;border-radius:4px;background:#EAD8B1;border:2px solid #7A4A28;box-shadow:inset 0 1px 0 #FFF4D6;font-size:12px;line-height:1.45;color:#2C1B12;">
            <div style="display:flex;align-items:center;gap:6px;font-weight:800;color:#4A2B18;border-bottom:1px solid #B59262;padding-bottom:4px;margin-bottom:5px;">
              ${renderMinigamePixelIcon('magnifier', '', 14)}
              <span>PAPAN BERKAS ARSIP KEDAI (READ-ONLY)</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 8px;">
              <span>• NIB Mikro: <strong>Aktif</strong></span>
              <span>• Siskamling RW 04: <strong>Lunas</strong></span>
              <span>• Retribusi TPS: <strong>Lunas</strong></span>
              <span>• Kebijakan Kas: <strong>Wajib Faktur</strong></span>
            </div>
          </div>
        </div>
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--gold-bright);font-weight:800;">
              ${renderMinigamePixelIcon('gavel', '', 15)}
              <span>PILIH BUKTI HUKUM UNTUK POS TERPILIH:</span>
            </div>
            <span class="mono" style="font-size:12px;color:#E8DAC0;">[W/S] POS • [1-4] BUKTI</span>
          </div>
          <div id="ormas-args"></div>
          <div id="ormas-feedback" style="margin-top:6px;font-size:13px;min-height:22px;display:flex;align-items:center;gap:6px;">
            <img src="${getPortraitUrl('awen')}" class="mg-res-portrait" style="width:26px;height:26px;" alt="Awen" />
            <span>Pilih pos tagihan di kiri, lalu cocokan dengan dokumen hukum yang relevan di kanan!</span>
          </div>
        </div>
      </div>
    </div>
  `;

  const stageEl = root.querySelector('#mg3-stage');
  const battleCanvas = root.querySelector('#mg3-battle-canvas');
  const itemsEl = root.querySelector('#ormas-items');
  const argsEl = root.querySelector('#ormas-args');
  const totalBadge = root.querySelector('#mg3-total');
  const sumEl = root.querySelector('#ormas-sum');
  const fbEl = root.querySelector('#ormas-feedback');
  const timerEl = root.querySelector('#mg3-timer');

  const scene = createThreeLayerScene(battleCanvas, STAGE_W, STAGE_H, 'golden');
  const feel = createGameFeelEngine();

  const awenImg = getArtImage('portrait_awen');
  const ormasImg = getArtImage('portrait_ormas');

  function triggerOrmasStrike(dmgAmount, isFinal) {
    // 45ms anticipation windup: Awen pulls back with 1-frame glasses glint before throwing gavel dossier!
    battle.awenWindup = 1.0;
    glassesGlintT = 0.24;
    feel.triggerSquash('awen', 0.86, 1.15, 0.14);

    const launchStrike = () => {
      if (ended && !battle.ormasKo) return;
      battle.awenWindup = 0;
      battle.awenDash = 1.0;
      battle.awenShout = isFinal ? 'FINAL SKAKMAT!' : 'OBJECTION!';
      feel.triggerSquash('awen', 1.24, 0.8, 0.22);
      sfx.animeCutIn();
      sfx.mgWhoosh(1);
      battle.cutIn = {
        elapsed: 0,
        duration: 0.56,
        title: isFinal ? 'FINAL K.O.!!' : 'OBJECTION!!'
      };
      battle.projectile = {
        x: 204,
        y: 122,
        startX: 204,
        targetX: 608,
        dmg: dmgAmount,
        isFinal
      };
      battle.smearTrails.push({
        x1: 188,
        y1: 122,
        x2: 332,
        y2: 118,
        life: 0.22,
        maxLife: 0.22,
        color: '#FAD4A6'
      });
    };

    feel.scheduleAnticipation(45, launchStrike);
    if (typeof window === 'undefined' || !window.requestAnimationFrame) launchStrike();
  }

  function submitArg(matchId) {
    if (ended || finishing) return false;
    const targetItem = items.find((i) => i.id === selectedId);
    if (!targetItem || targetItem.cleared) return false;

    if (matchId === selectedId) {
      targetItem.cleared = true;
      combo++;
      updateMinigameComboMeter(root, 'mg3-combo', combo);
      sfx.mgCombo(combo);
      const next = items.find((i) => !i.cleared);
      triggerOrmasStrike(targetItem.amount, !next);
      spawnMinigameFloatPop(stageEl, `PASAL TELAK! -${Math.round(targetItem.amount / 1000)}rb`, 'good');
      if (fbEl) {
        fbEl.innerHTML = `${renderMinigamePixelIcon('stamp_ok', '', 16)} <span class="text-good"><strong>TELAK!</strong> ${targetItem.label} gugur jadi Rp0!</span>`;
      }
      if (!next) {
        finishing = true;
        clearInterval(timerInterval);
        renderCards();
        showMinigameOutcomeBanner(stageEl, true, 'K.O.! PROPOSAL FIKTIF GUGUR!', 'Oknum Ormas kabur terbirit-birit kena pasal hukum!');
        finishTimeout = setTimeout(() => {
          endGame(true, { headline: 'K.O.! Oknum Ormas Kabur Terbirit-Birit!' });
        }, 1150);
        return true;
      }
      selectedId = next.id;
      renderCards();
      return true;
    }

    // Wrong match penalty
    combo = 0;
    updateMinigameComboMeter(root, 'mg3-combo', combo);
    sfx.mgBuzz();
    feel.triggerDirectionalShake(9, 2, 0.24);
    feel.triggerSquash('ormas', 1.14, 0.88, 0.2);
    feel.spawnParticles(616, 118, 'bad', 10);
    feel.spawnFloatNumber(616, 86, `-${cfg.wrongMatchTimePenaltySec}s`, '#FFB0B0', { size: 15 });
    triggerStageShake(stageEl, 'hard');
    battle.ormasShout = 'HEHE! SALAH PASAL DEK!';
    timeLeft = Math.max(cfg.minTimeAfterPenaltySec, timeLeft - cfg.wrongMatchTimePenaltySec);
    if (timerEl) {
      timerEl.textContent = `${timeLeft}s`;
      if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
    }
    updateMinigameTimerBar(root, 'mg3-tbar', timeLeft, maxDuration, cfg.urgentSec);
    if (fbEl) {
      fbEl.innerHTML = `${renderMinigamePixelIcon('stamp_fake', '', 16)} <span class="text-danger">Bukti belum sesuai pos tagihan terpilih! Cermati arsip legal kedai (-${cfg.wrongMatchTimePenaltySec} detik)</span>`;
    }
    return false;
  }

  function triggerTimeoutLoss() {
    if (ended || finishing) return;
    finishing = true;
    clearInterval(timerInterval);
    sfx.mgBuzz();
    feel.triggerDirectionalShake(11, 4, 0.3);
    triggerStageShake(stageEl, 'hard');
    const rem = items.filter((i) => !i.cleared).reduce((a, b) => a + b.amount, 0);
    showMinigameOutcomeBanner(stageEl, false, 'WAKTU DEBAT HABIS!', `Masih tersisa klaim ${formatRp(rem)} yang belum terpatahkan.`);
    finishTimeout = setTimeout(() => endGame(false), 620);
  }

  function renderCards() {
    const remaining = items.filter((i) => !i.cleared).reduce((acc, i) => acc + i.amount, 0);
    if (totalBadge) totalBadge.textContent = `KLAIM: ${formatRp(remaining)}`;
    if (sumEl) sumEl.textContent = formatRp(remaining);

    if (itemsEl) {
      itemsEl.innerHTML = items
        .map(
          (it, idx) => `
          <div class="ormas-item ${it.cleared ? 'cleared' : ''} ${selectedId === it.id && !it.cleared ? 'active' : ''}" data-id="${it.id}">
            <span style="display:flex;align-items:center;gap:7px;">
              ${renderMinigamePixelIcon(it.cleared ? 'stamp_ok' : 'alert', '', 15)}
              <span>${it.label}</span>
            </span>
            <strong class="mono">${formatRp(it.amount)}</strong>
          </div>`
        )
        .join('');

      itemsEl.querySelectorAll('.ormas-item').forEach((el) => {
        el.onclick = () => {
          if (ended || finishing) return;
          const found = items.find((i) => i.id === el.dataset.id);
          if (found && !found.cleared) {
            selectedId = found.id;
            sfx.click();
            renderCards();
          }
        };
      });
    }

    if (argsEl) {
      argsEl.innerHTML = args
        .map((a, idx) => {
          const used = items.find((i) => i.id === a.matchId)?.cleared;
          return `
            <button class="arg-card" data-match="${a.matchId}" ${used ? 'disabled' : ''}>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <strong style="display:flex;align-items:center;gap:7px;color:var(--gold-bright);font-size:13px;">
                  ${renderMinigamePixelIcon(a.iconId, '', 16)}
                  <span>${a.title}</span>
                </strong>
                <span class="mono" style="font-size:12px;padding:1px 5px;border:1px solid #7A4A28;border-radius:3px;background:#2A1A14;color:#FAD4A6;">[${idx + 1}]</span>
              </div>
              <span style="display:block;margin-top:3px;font-size:12px;color:var(--text-muted);line-height:1.4;">${a.desc}</span>
            </button>`;
        })
        .join('');

      argsEl.querySelectorAll('.arg-card').forEach((btn) => {
        btn.onclick = () => submitArg(btn.dataset.match);
      });
    }
  }

  // Pointer & Keyboard handlers
  function getLogicalPoint(e) {
    if (!battleCanvas || typeof battleCanvas.getBoundingClientRect !== 'function') return null;
    const r = battleCanvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: ((e.clientX - r.left) / r.width) * STAGE_W,
      y: ((e.clientY - r.top) / r.height) * STAGE_H
    };
  }

  if (battleCanvas) {
    battleCanvas.onpointermove = (e) => {
      const p = getLogicalPoint(e);
      if (p) mouse = { x: p.x, y: p.y, inside: true };
    };
    battleCanvas.onpointerleave = () => {
      mouse.inside = false;
    };
    // Deterministic test hooks
    battleCanvas._day3Select = (id) => {
      const f = items.find((i) => i.id === id && !i.cleared);
      if (f) {
        selectedId = f.id;
        renderCards();
      }
    };
    battleCanvas._day3SubmitArg = (matchId) => submitArg(matchId);
    battleCanvas._day3Expire = () => {
      timeLeft = 0;
      triggerTimeoutLoss();
    };
    battleCanvas._day3Items = items;
  }

  const onKeyDown = (e) => {
    if (ended || finishing) return;
    const activeItems = items.filter((i) => !i.cleared);
    if (!activeItems.length) return;
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      const ci = Math.max(0, activeItems.findIndex((i) => i.id === selectedId));
      selectedId = activeItems[(ci + 1) % activeItems.length].id;
      sfx.click();
      renderCards();
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      const ci = Math.max(0, activeItems.findIndex((i) => i.id === selectedId));
      selectedId = activeItems[(ci + activeItems.length - 1) % activeItems.length].id;
      sfx.click();
      renderCards();
    } else if (e.key >= '1' && e.key <= '4') {
      const idx = Number(e.key) - 1;
      const chosen = args[idx];
      if (chosen) {
        e.preventDefault();
        submitArg(chosen.matchId);
      }
    }
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKeyDown);
  }

  // ============================================================
  // 3-LAYER HI-BIT GOLDEN HOUR PECINAN DUEL RENDERERS
  // ============================================================

  function drawGoldenStreetBg(ctx, W, H, cache) {
    const optBg = getMinigameArtImage('day3_ormas', 'bg');
    if (optBg) {
      ctx.drawImage(optBg, 0, 0, W, H);
      return;
    }

    const baked = cache.getOrBake('day3_golden_street_v1', W, H, (octx, ow, oh) => {
      // 1. ASFTU Golden Hour Sky + Bayer 4x4 dither bands
      const skyH = 128;
      const sky = octx.createLinearGradient(0, 0, 0, skyH);
      sky.addColorStop(0, '#4A426E');
      sky.addColorStop(0.5, '#C86452');
      sky.addColorStop(1, '#F2A65A');
      octx.fillStyle = sky;
      octx.fillRect(0, 0, ow, skyH);
      drawOrderedDither(octx, 0, 44, ow, 28, '#C86452', 0.34, 2);
      drawOrderedDither(octx, 0, 88, ow, 26, '#FFD88A', 0.24, 2);

      // Low sunset disc + warm halo behind skyline
      octx.fillStyle = 'rgba(255, 224, 148, 0.24)';
      octx.fillRect(354, 48, 112, 58);
      octx.fillStyle = '#FFD88A';
      octx.fillRect(382, 62, 56, 36);
      octx.fillStyle = '#FFF5DC';
      octx.fillRect(392, 68, 36, 22);

      // 2. Distant Pecinan rooftops silhouette (purple-umber warm shadows)
      octx.fillStyle = '#3B2938';
      const roofs = [
        [0, 74, 88, 56], [88, 60, 74, 70], [162, 82, 86, 48],
        [248, 68, 72, 62], [320, 92, 168, 38], [488, 66, 84, 64],
        [572, 78, 94, 52], [666, 56, 78, 74], [744, 72, 76, 58]
      ];
      for (const [rx, ry, rw, rh] of roofs) {
        octx.fillRect(rx, ry, rw, rh);
        octx.fillStyle = '#553848';
        octx.fillRect(rx + 2, ry, rw - 4, 3);
        octx.fillStyle = '#3B2938';
      }

      // 3. Left-Side Kedai Kopi Hok Seng 3-Tone Storefront
      octx.fillStyle = WARM_OUTLINE.primary;
      octx.fillRect(10, 42, 236, 102);
      // Cream plaster wall (3-tone: base, shaded under-eave, warm rim highlight)
      octx.fillStyle = '#EBD9B7';
      octx.fillRect(14, 66, 228, 76);
      octx.fillStyle = '#D5BC91';
      octx.fillRect(14, 66, 228, 12);
      octx.fillStyle = '#FFF4D6';
      octx.fillRect(238, 66, 4, 76);
      // Terracotta roof tiles (3-tone)
      octx.fillStyle = '#9E3A26';
      octx.fillRect(6, 42, 244, 24);
      octx.fillStyle = '#C95439';
      octx.fillRect(8, 44, 240, 8);
      octx.fillStyle = '#6E2417';
      for (let tx = 14; tx < 246; tx += 12) octx.fillRect(tx, 50, 2, 16);
      // Striped jade & brass awning
      for (let i = 0; i < 14; i++) {
        octx.fillStyle = i % 2 === 0 ? '#246E54' : '#E6A938';
        octx.fillRect(16 + i * 16, 84, 16, 14);
        octx.fillStyle = i % 2 === 0 ? '#1A523E' : '#B57D20';
        octx.fillRect(16 + i * 16, 94, 16, 4);
      }
      // Glowing kopitiam windows & open door
      octx.fillStyle = WARM_OUTLINE.primary;
      octx.fillRect(30, 104, 54, 34);
      octx.fillRect(104, 102, 48, 40);
      octx.fillRect(168, 104, 54, 34);
      octx.fillStyle = '#FFCA5C';
      octx.fillRect(32, 106, 50, 30);
      octx.fillRect(106, 104, 44, 38);
      octx.fillRect(170, 106, 50, 30);
      octx.fillStyle = '#FFF1C9';
      octx.fillRect(36, 108, 12, 10);
      octx.fillRect(174, 108, 12, 10);
      // Teak signboard
      octx.fillStyle = '#4A2B18';
      octx.fillRect(54, 66, 148, 16);
      octx.fillStyle = '#D9A441';
      octx.fillRect(56, 68, 144, 2);
      octx.fillStyle = '#FFF1C9';
      octx.font = '800 9.5px "JetBrains Mono", Consolas, monospace';
      octx.textAlign = 'center';
      octx.fillText('KEDAI HOK SENG • 1998', 128, 78);

      // 4. Right-Side Rival Street Shophouse Silhouette (shaded violet-brown)
      octx.fillStyle = WARM_OUTLINE.primary;
      octx.fillRect(584, 54, 228, 90);
      octx.fillStyle = '#4C3642';
      octx.fillRect(588, 74, 220, 68);
      octx.fillStyle = '#6A4C59';
      octx.fillRect(588, 74, 5, 68); // Sunset rim light edge!
      octx.fillStyle = '#7A3229';
      octx.fillRect(580, 54, 234, 20);
      octx.fillStyle = '#D94E8A';
      octx.fillRect(622, 82, 118, 12);
      octx.fillStyle = '#33222B';
      octx.fillRect(626, 84, 110, 8);

      // 5. Cobblestone Sidewalk & Warm Sunset Asphalt Arena
      octx.fillStyle = WARM_OUTLINE.primary;
      octx.fillRect(0, 140, ow, 4);
      octx.fillStyle = '#8F735B';
      octx.fillRect(0, 144, ow, 16);
      octx.fillStyle = '#B89674';
      octx.fillRect(0, 144, ow, 4);
      for (let bx = 0; bx < ow; bx += 28) {
        octx.fillStyle = '#6B5240';
        octx.fillRect(bx, 144, 2, 16);
      }
      drawWetAsphaltTexture(octx, 0, 160, ow, oh - 160, { base: '#3B2938', wet: '#4E313D' });
      // Golden sunset street reflections
      octx.fillStyle = 'rgba(255, 202, 92, 0.24)';
      octx.fillRect(72, 174, 68, 4);
      octx.fillRect(360, 182, 100, 5);
      octx.fillRect(582, 178, 56, 4);
    });

    if (baked) ctx.drawImage(baked, 0, 0);
  }

  function drawPixelChibiAwen(ctx, x, y, t, dashing, windingUp) {
    const ix = snapPx(x);
    const iy = snapPx(y);
    const sq = feel.sampleSquash('awen');
    const stepBob = Math.floor(t * 4) % 2 === 0 ? 0 : -1;

    drawContactShadow(ctx, ix, iy + 28, 22, 6, 'golden');

    ctx.save();
    ctx.translate(ix, iy + 24);
    ctx.scale(sq.sx, sq.sy);
    ctx.translate(0, -24 + stepBob);

    // Prefer custom sprite sheet if dropped into manifest.json
    const drewCustom = drawCustomFullBodySprite(ctx, 'awen', 0, 24, {
      state: dashing ? 'run' : 'idle',
      walkPhase: t * 6,
      targetHeight: 62,
      flipX: false
    });

    if (!drewCustom) {
      const lean = dashing ? 6 : windingUp ? -5 : 0;
      ctx.translate(lean, 0);
      // Shoes
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-10, 20, 8, 6);
      ctx.fillRect(2, 20, 8, 6);
      // Trousers
      ctx.fillStyle = '#2B3E52';
      ctx.fillRect(-9, 10, 7, 12);
      ctx.fillRect(2, 10, 7, 12);
      // Torso (cream kopitiam shirt + emerald barista apron, 3-tone)
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-13, -8, 26, 20);
      ctx.fillStyle = '#F4E7CB';
      ctx.fillRect(-11, -6, 22, 16);
      ctx.fillStyle = '#246E54';
      ctx.fillRect(-8, -4, 16, 16);
      ctx.fillStyle = '#389674';
      ctx.fillRect(-6, -2, 6, 12);
      // Extended pointing / throwing arm holding golden legal dossier
      const armX = dashing ? 14 : windingUp ? -14 : 10;
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(armX - 2, -4, 12, 8);
      ctx.fillStyle = '#F2C6A0';
      ctx.fillRect(armX, -2, 8, 5);
      // Dossier folder in hand
      ctx.fillStyle = '#D9A441';
      ctx.fillRect(armX + 5, -6, 8, 10);
      ctx.fillStyle = '#FFF4D6';
      ctx.fillRect(armX + 6, -4, 5, 6);

      // Head (3-tone skin + warm hair + rim light)
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-12, -28, 24, 22);
      ctx.fillStyle = '#F2C6A0';
      ctx.fillRect(-10, -24, 20, 16);
      ctx.fillStyle = '#E0A882';
      ctx.fillRect(-10, -12, 20, 4);
      // Hair + golden sunset rim highlight on right edge
      ctx.fillStyle = '#2A1A14';
      ctx.fillRect(-11, -28, 22, 7);
      ctx.fillRect(-11, -24, 4, 8);
      ctx.fillStyle = '#FFD88A';
      ctx.fillRect(9, -24, 2, 14);
      // Signature BA Glasses!
      ctx.fillStyle = '#2A1A14';
      ctx.fillRect(-7, -19, 7, 5);
      ctx.fillRect(2, -19, 7, 5);
      ctx.fillRect(0, -18, 2, 2);
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(-6, -18, 5, 3);
      ctx.fillRect(3, -18, 5, 3);

      // 1-frame sharp anime glasses glint during anticipation!
      if (glassesGlintT > 0) {
        ctx.fillStyle = '#FFF9E4';
        ctx.fillRect(4, -22, 2, 10);
        ctx.fillRect(0, -18, 10, 2);
      }
    }
    ctx.restore();
  }

  function drawPixelChibiOrmas(ctx, x, y, t, isHit, isKo) {
    const ix = snapPx(x);
    const iy = snapPx(y);
    const sq = feel.sampleSquash('ormas');
    const stepBob = isHit ? -4 : Math.floor(t * 3.5) % 2 === 0 ? 0 : -1;

    if (!isKo) {
      drawContactShadow(ctx, ix, iy + 28, 24, 6, 'golden');
    }

    ctx.save();
    ctx.translate(ix, iy + 24);
    if (isKo) {
      ctx.rotate(battle.ormasSpin);
    } else if (isHit) {
      ctx.rotate(0.24 * Math.min(1, battle.ormasHitTimer * 1.5));
      ctx.scale(1.18, 0.82);
    } else {
      ctx.scale(sq.sx, sq.sy);
    }
    ctx.translate(0, -24 + stepBob);

    const drewCustom = drawCustomFullBodySprite(ctx, 'ormas', 0, 24, {
      state: isHit ? 'hurt' : 'idle',
      walkPhase: t * 4,
      targetHeight: 64,
      flipX: true
    });

    if (!drewCustom) {
      // Heavy boots
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-12, 20, 10, 6);
      ctx.fillRect(2, 20, 10, 6);
      // Dark cargo pants
      ctx.fillStyle = '#33262A';
      ctx.fillRect(-11, 10, 9, 12);
      ctx.fillRect(2, 10, 9, 12);
      // Broad torso with iconic orange-black striped vest (3-tone)
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-16, -10, 32, 22);
      ctx.fillStyle = '#D96B27';
      ctx.fillRect(-14, -8, 28, 18);
      ctx.fillStyle = '#F2994A';
      ctx.fillRect(-14, -8, 6, 18); // Sunset rim light on left facing Awen
      ctx.fillStyle = '#2A1A14';
      ctx.fillRect(-8, -8, 4, 18);
      ctx.fillRect(2, -8, 4, 18);
      ctx.fillRect(10, -8, 3, 18);
      // Gold chain & fake proposal paper in hand
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(-5, -4, 10, 3);
      ctx.fillStyle = '#F4E7CB';
      ctx.fillRect(-20, -2, 8, 10);
      ctx.fillStyle = '#C93B3B';
      ctx.fillRect(-19, 1, 6, 2);

      // Head + bandana + sunglasses (or X-eyes when hit!)
      ctx.fillStyle = WARM_OUTLINE.primary;
      ctx.fillRect(-13, -30, 26, 22);
      ctx.fillStyle = '#D89E72';
      ctx.fillRect(-11, -24, 22, 14);
      ctx.fillStyle = '#B87B50';
      ctx.fillRect(-11, -13, 22, 3);
      // Crimson bandana
      ctx.fillStyle = '#B8332A';
      ctx.fillRect(-12, -29, 24, 6);
      ctx.fillStyle = '#E85D5D';
      ctx.fillRect(-11, -28, 10, 2);
      // Rim light on left cheek
      ctx.fillStyle = '#FFD88A';
      ctx.fillRect(-11, -24, 2, 12);

      if (isHit) {
        // Warm impact flash & comic X-eyes
        ctx.fillStyle = '#FFF5DC';
        ctx.fillRect(-8, -21, 5, 5);
        ctx.fillRect(3, -21, 5, 5);
        ctx.fillStyle = '#C93B3B';
        ctx.fillRect(-7, -20, 3, 3);
        ctx.fillRect(4, -20, 3, 3);
        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(-4, -14, 8, 3);
      } else {
        // Smug shades
        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(-10, -21, 9, 5);
        ctx.fillRect(1, -21, 9, 5);
        ctx.fillStyle = '#F5B841';
        ctx.fillRect(-8, -20, 3, 1);
        ctx.fillRect(3, -20, 3, 1);
      }
    }

    // Warm crimson hit tint overlay
    if (isHit && !isKo) {
      ctx.fillStyle = `rgba(201, 59, 59, ${Math.min(0.42, battle.ormasHitTimer * 0.55).toFixed(2)})`;
      ctx.fillRect(-18, -32, 36, 60);
    }
    ctx.restore();
  }

  function drawForegroundParallax(ctx, W, H, t) {
    const px = ((mouse.x / W) - 0.5) * -14;
    const py = ((mouse.y / H) - 0.5) * -5;
    const optFg = getMinigameArtImage('day3_ormas', 'fg');
    if (optFg) {
      ctx.drawImage(optFg, snapPx(px), snapPx(py), W, H);
      return;
    }

    const sway = Math.sin(t * 1.6) * 2.5;
    ctx.save();
    ctx.translate(snapPx(px), snapPx(py));
    // Silhouetted wooden utility pole & overhead Nusantara electrical cables
    ctx.fillStyle = 'rgba(34, 20, 26, 0.86)';
    ctx.fillRect(-4, -6, 12, H + 12);
    ctx.fillRect(-4, 24, 28, 5);
    ctx.fillRect(W - 8, -6, 12, H + 12);
    ctx.fillRect(W - 24, 30, 28, 5);

    ctx.strokeStyle = 'rgba(38, 22, 28, 0.72)';
    ctx.lineWidth = 2;
    for (const [y1, y2, sag] of [[14, 20, 18], [26, 34, 26]]) {
      ctx.beginPath();
      ctx.moveTo(4, y1);
      ctx.quadraticCurveTo(W * 0.5, (y1 + y2) / 2 + sag + sway, W - 4, y2);
      ctx.stroke();
    }

    // Silhouetted angsana tree branch & leaves in top-left/top-right corners
    ctx.fillStyle = 'rgba(42, 24, 22, 0.78)';
    for (let i = 0; i < 6; i++) {
      const lx = 10 + i * 16 + snapPx(sway * 0.6);
      const ly = 4 + (i % 2) * 7;
      ctx.fillRect(lx, ly, 12, 6);
      ctx.fillRect(W - 24 - i * 15 - snapPx(sway * 0.5), 6 + (i % 2) * 6, 12, 6);
    }
    ctx.restore();
  }

  function battleLoop(ts) {
    if (ended && !battle.ormasKo) return;
    const rawDt = lastTs ? Math.min(0.06, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    const simDt = feel.step(rawDt);
    elapsed += simDt;

    if (impactFrameMs > 0) impactFrameMs = Math.max(0, impactFrameMs - rawDt * 1000);
    if (glassesGlintT > 0) glassesGlintT = Math.max(0, glassesGlintT - rawDt);

    if (battle.cutIn) {
      battle.cutIn.elapsed += rawDt;
      if (battle.cutIn.elapsed >= battle.cutIn.duration) battle.cutIn = null;
    }
    if (battle.awenDash > 0) battle.awenDash = Math.max(0, battle.awenDash - simDt * 3.4);
    if (battle.ormasHitTimer > 0) {
      battle.ormasHitTimer = Math.max(0, battle.ormasHitTimer - simDt);
      battle.ormasRecoilX = battle.ormasHitTimer * 56;
    } else {
      battle.ormasRecoilX = 0;
    }

    // Rising coffee steam from Kedai Hok Seng kitchen window
    if (Math.random() < simDt * 6) {
      battle.steamPuffs.push({
        x: 52 + Math.random() * 140,
        y: 112,
        vx: 4 + Math.random() * 6,
        vy: -14 - Math.random() * 10,
        life: 1.0
      });
    }
    for (let i = battle.steamPuffs.length - 1; i >= 0; i--) {
      const p = battle.steamPuffs[i];
      p.life -= simDt * 0.9;
      p.x += p.vx * simDt;
      p.y += p.vy * simDt;
      if (p.life <= 0) battle.steamPuffs.splice(i, 1);
    }

    // Update smear motion ribbons
    for (let i = battle.smearTrails.length - 1; i >= 0; i--) {
      battle.smearTrails[i].life -= rawDt;
      if (battle.smearTrails[i].life <= 0) battle.smearTrails.splice(i, 1);
    }

    // Flying pixel gavel/dossier projectile
    if (battle.projectile) {
      battle.projectile.x += rawDt * 1450;
      if (battle.projectile.x >= battle.projectile.targetX) {
        const proj = battle.projectile;
        battle.projectile = null;
        battle.ormasHitTimer = proj.isFinal ? 1.35 : 0.88;
        battle.ormasShout = hitShouts[Math.min(hitCount, hitShouts.length - 1)];
        hitCount++;
        sfx.hit();
        if (proj.isFinal) sfx.mgSuccess(2);
        feel.triggerHitstop(proj.isFinal ? 85 : 62);
        feel.triggerDirectionalShake(proj.isFinal ? 13 : 9, -3, proj.isFinal ? 0.34 : 0.22);
        feel.triggerSquash('ormas', 1.28, 0.74, 0.28);
        feel.spawnParticles(616, 124, 'spark', proj.isFinal ? 26 : 16);
        feel.spawnParticles(616, 134, 'paper', 10);
        // Warm monochrome-accent impact frame (60-80ms)!
        impactFrameMs = proj.isFinal ? 80 : combo >= 2 ? 62 : 48;
        impactAccent = proj.isFinal ? '#FFD166' : '#E85D5D';
        battle.impacts.push({
          x: 616,
          y: 96,
          text: proj.isFinal ? 'K.O.!!' : `PLAK! -${Math.round(proj.dmg / 1000)}rb`,
          life: 0.95,
          maxLife: 0.95,
          big: proj.isFinal
        });
        if (proj.isFinal) {
          battle.ormasKo = true;
          battle.ormasKoTime = 0;
          setTimeout(() => sfx.animeTwinkle(), 560);
        }
      }
    }

    if (battle.ormasKo) {
      battle.ormasKoTime += rawDt;
      battle.ormasFlyX += rawDt * 420;
      battle.ormasFlyY -= rawDt * 210;
      battle.ormasSpin += rawDt * 16;
    }

    // Smooth camera zoom when combo >= 3 or timeLeft < 10s
    const targetZoom = combo >= 3 || timeLeft < 10 ? 1.045 : 1.0;
    camZoom += (targetZoom - camZoom) * Math.min(1, rawDt * 5.5);

    const remaining = items.filter((i) => !i.cleared).reduce((a, b) => a + b.amount, 0);
    const hpRatio = remaining / totalClaimInitial;
    const criticalIntensity = timeLeft <= cfg.urgentSec ? 1 - Math.max(0, timeLeft) / Math.max(1, cfg.urgentSec) : 0;

    scene.render(elapsed, {
      feel,
      atmosphere: {
        godRays: true,
        dust: true,
        bokeh: true,
        lanterns: [
          { x: 64, y: 102, r: 48, color: 'rgba(255, 202, 92, 0.34)', phase: 0.2 },
          { x: 186, y: 102, r: 48, color: 'rgba(255, 202, 92, 0.30)', phase: 1.4 }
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
        drawGoldenStreetBg(ctx, W, H, cache);
        // Subtle coffee steam drifting from Hok Seng windows
        for (const p of battle.steamPuffs) {
          ctx.fillStyle = `rgba(255, 245, 224, ${(p.life * 0.42).toFixed(2)})`;
          const sz = snapPx(3 + (1 - p.life) * 4);
          ctx.fillRect(snapPx(p.x), snapPx(p.y), sz, sz);
        }
        ctx.restore();
      },
      drawEntities: (ctx, W, H, t) => {
        ctx.save();
        if (camZoom > 1.001) {
          ctx.translate(W / 2, H / 2);
          ctx.scale(camZoom, camZoom);
          ctx.translate(-W / 2, -H / 2);
        }

        // Focused speed lines only during active strike / K.O. (no JoJo idle aura!)
        if (battle.ormasHitTimer > 0 || battle.projectile || battle.ormasKo) {
          drawAnimeSpeedLines(ctx, W, H, 616, 126, t, 'rgba(255, 216, 138, 0.36)', 32, 0.22);
        }

        // Standing Awen (Left) & Standing Oknum Ormas (Right)
        const awenX = 186 + Math.sin(battle.awenDash * Math.PI) * 68;
        const awenY = 148;
        drawPixelChibiAwen(ctx, awenX, awenY, t, battle.awenDash > 0.1, battle.awenWindup > 0);

        const isHit = battle.ormasHitTimer > 0;
        const ormasX = 616 + battle.ormasRecoilX + battle.ormasFlyX + (isHit ? Math.sin(t * 60) * 5 : 0);
        const ormasY = 148 + battle.ormasFlyY;
        drawPixelChibiOrmas(ctx, ormasX, ormasY, t, isHit, battle.ormasKo);

        // Orbiting dizzy stars when struck
        if (isHit && !battle.ormasKo) {
          drawOrbitingStars(ctx, ormasX, ormasY - 40, 32, 9, t, 4);
        }

        // Teak-framed portrait medallions (left & right top corners)
        drawWarmPixelFrame(ctx, 18, 12, 54, 54, { fill: '#2A1A14', bevel: '#52B788', shadow: false });
        if (awenImg) ctx.drawImage(awenImg, 22, 16, 46, 46);

        drawWarmPixelFrame(ctx, W - 72, 12, 54, 54, { fill: '#2A1A14', bevel: isHit ? '#E85D5D' : '#F5B841', shadow: false });
        if (ormasImg) ctx.drawImage(ormasImg, W - 68, 16, 46, 46);

        // Awen Speech Plaque
        drawWarmPixelFrame(ctx, 80, 14, 224, 28, { fill: '#233329', bevel: '#52B788', shadow: false });
        ctx.fillStyle = '#C9FFE2';
        ctx.font = '800 11px "Space Grotesk", "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`AWEN: "${battle.awenShout}"`, 90, 32);

        // Diegetic Boss Claim HP Bar (Top Right)
        drawWarmPixelFrame(ctx, 438, 14, 302, 26, { fill: '#241714', bevel: '#C93B3B', shadow: false });
        if (hpRatio > 0) {
          const barW = Math.max(6, snapPx(292 * hpRatio));
          ctx.fillStyle = '#C93B3B';
          ctx.fillRect(443, 19, barW, 16);
          ctx.fillStyle = '#F28B50';
          ctx.fillRect(443, 19, barW, 5);
        }
        ctx.fillStyle = '#FFF5DC';
        ctx.font = '800 10.5px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`HP KLAIM ORMAS: ${formatRp(remaining)}`, 589, 31);

        // Center VS wooden crest
        drawWarmPixelFrame(ctx, 386, 98, 48, 30, { fill: '#4A2B18', bevel: '#D9A441', shadow: false });
        ctx.fillStyle = '#FFF1C9';
        ctx.font = 'bold 12px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('VS', 410, 119);

        // Ormas Speech Plaque
        if (!battle.ormasKo) {
          drawWarmPixelFrame(ctx, 456, 180, 294, 26, {
            fill: isHit ? '#5A1B1B' : '#362118',
            bevel: isHit ? '#FFD166' : '#D96B27',
            shadow: false
          });
          ctx.fillStyle = isHit ? '#FFF1C9' : '#FAD4A6';
          ctx.font = '800 11px "Space Grotesk", "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`ORMAS: "${battle.ormasShout}"`, 603, 197);
        }

        // Smear motion streaks
        for (const sm of battle.smearTrails) {
          const alpha = Math.max(0, sm.life / sm.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha * 0.85;
          ctx.strokeStyle = sm.color;
          ctx.lineWidth = 6 * alpha;
          ctx.beginPath();
          ctx.moveTo(sm.x1, sm.y1);
          ctx.lineTo(sm.x2, sm.y2);
          ctx.stroke();
          ctx.restore();
        }

        // Flying Pixel Gavel & Legal Dossier Projectile (zero OS emoji!)
        if (battle.projectile) {
          const px = snapPx(battle.projectile.x);
          const py = snapPx(battle.projectile.y);
          ctx.save();
          const trGrd = ctx.createLinearGradient(px - 108, py, px, py);
          trGrd.addColorStop(0, 'rgba(255, 209, 102, 0)');
          trGrd.addColorStop(0.6, 'rgba(232, 126, 56, 0.72)');
          trGrd.addColorStop(1, 'rgba(255, 245, 220, 0.96)');
          ctx.fillStyle = trGrd;
          ctx.fillRect(px - 108, py - 9, 108, 18);
          drawComicStarburst(ctx, px, py, 22, 11, 8, '#FFD166', '#C93B3B');
          drawMinigamePixelIcon(ctx, 'gavel', px, py, 22);
          ctx.restore();
        }

        // Comic Pixel Hit Explosions
        for (let i = battle.impacts.length - 1; i >= 0; i--) {
          const im = battle.impacts[i];
          im.life -= rawDt;
          im.y -= 20 * rawDt;
          const r = Math.max(0, im.life / im.maxLife);
          ctx.save();
          ctx.globalAlpha = Math.min(1, r * 1.4);
          const rad = (im.big ? 56 : 38) * (0.72 + (1 - r) * 0.45);
          if (r > 0.3) {
            drawComicStarburst(ctx, im.x, im.y + 10, rad, rad * 0.48, 10, '#FFD166', '#C93B3B');
          }
          ctx.font = `bold ${im.big ? 17 : 12}px "Press Start 2P", monospace`;
          ctx.textAlign = 'center';
          ctx.fillStyle = WARM_OUTLINE.primary;
          ctx.fillText(im.text, snapPx(im.x) + 2, snapPx(im.y) + 16);
          ctx.fillStyle = '#FFF9EB';
          ctx.fillText(im.text, snapPx(im.x), snapPx(im.y) + 14);
          ctx.restore();
          if (im.life <= 0) battle.impacts.splice(i, 1);
        }

        // Team Rocket Sky-Twinkle Star on K.O.
        if (battle.ormasKo && battle.ormasKoTime > 0.45) {
          drawTeamRocketTwinkle(ctx, 738, 42, t);
        }

        // Diagonal Anime Cut-In Slash
        if (battle.cutIn) {
          drawAnimeCutIn(ctx, W, H, battle.cutIn.elapsed / battle.cutIn.duration, {
            portraitImg: awenImg,
            title: battle.cutIn.title,
            subtitle: 'AWEN • BUKTI HUKUM',
            accent: '#FFD166',
            bgStart: '#1D4D3A',
            bgEnd: '#2A1A14',
            flash: false
          });
        }

        ctx.restore();
      },
      drawFg: (ctx, W, H, t) => {
        drawForegroundParallax(ctx, W, H, t);
        if (combo >= 2) {
          drawDiegeticComboMeter(ctx, 134, 60, combo);
        }
        // Short warm monochrome-accent impact frame (no harsh pure-white flash!)
        if (impactFrameMs > 0) {
          const alpha = Math.min(0.84, impactFrameMs / 75);
          ctx.save();
          ctx.fillStyle = `rgba(36, 20, 14, ${(alpha * 0.72).toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = `rgba(255, 245, 220, ${(alpha * 0.85).toFixed(2)})`;
          ctx.fillRect(0, snapPx(H * 0.36), W, snapPx(H * 0.28));
          ctx.fillStyle = impactAccent;
          ctx.fillRect(0, snapPx(H * 0.36) - 4, W, 4);
          ctx.fillRect(0, snapPx(H * 0.64), W, 4);
          ctx.restore();
        }
      }
    });

    rafId = requestAnimationFrame(battleLoop);
  }

  const timerInterval = setInterval(() => {
    if (ended || finishing) return;
    timeLeft--;
    if (timerEl) {
      timerEl.textContent = `${timeLeft}s`;
      if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
    }
    updateMinigameTimerBar(root, 'mg3-tbar', timeLeft, maxDuration, cfg.urgentSec);
    if (timeLeft > 0 && timeLeft <= cfg.urgentSec) {
      sfx.mgHeartbeat(1 - timeLeft / Math.max(1, cfg.urgentSec));
    }
    if (timeLeft <= 0) {
      triggerTimeoutLoss();
    }
  }, 1000);

  function endGame(won, payload) {
    if (ended) return;
    ended = true;
    clearInterval(timerInterval);
    clearTimeout(finishTimeout);
    cancelAnimationFrame(rafId);
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('keydown', onKeyDown);
    }
    finish(won, payload);
  }

  updateMinigameTimerBar(root, 'mg3-tbar', timeLeft, maxDuration, cfg.urgentSec);
  renderCards();
  rafId = requestAnimationFrame(battleLoop);
}
