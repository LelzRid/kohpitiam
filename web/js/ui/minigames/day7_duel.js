// HARI 7: DUEL FINAL SIDANG BANK NUSANTARA — Hi-Bit 3-Layer Bank Courtroom Pixel Art, Gavel Smear, Impact Frame & Diegetic Ledger Snapshot

import { ECONOMY_BALANCE, MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import { formatRp, getCumulativeAnalytics } from '../../engine/state.js';
import { getArtImage, getMinigameArtImage, getPortraitUrl } from '../../render/pixelArtAtlas.js';
import { drawCustomFullBodySprite } from '../../render/spriteSheetEngine.js';
import { drawAnimeCutIn, drawAnimeSpeedLines } from '../../render/animeFx.js';
import {
  createGameFeelEngine,
  createThreeLayerScene,
  drawContactShadow,
  drawDiegeticComboMeter,
  drawMinigamePixelIcon,
  drawOrderedDither,
  drawWarmPixelFrame,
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
const STAGE_H = 218;

function buildDistinctPercentOptions(correctVal, candidateOffsets, minVal, maxVal) {
  const used = new Set([correctVal]);
  const distractors = [];
  for (const offset of candidateOffsets) {
    let candidate = Math.max(minVal, Math.min(maxVal, correctVal + offset));
    let step = 0;
    while (used.has(candidate) && step < 40) {
      step++;
      const dir = offset >= 0 ? 1 : -1;
      const alt = Math.max(minVal, Math.min(maxVal, candidate + dir * (step * 7)));
      if (!used.has(alt)) {
        candidate = alt;
        break;
      }
      const altOpp = Math.max(minVal, Math.min(maxVal, correctVal - dir * (step * 9)));
      if (!used.has(altOpp)) {
        candidate = altOpp;
        break;
      }
    }
    if (!used.has(candidate)) {
      used.add(candidate);
      distractors.push(candidate);
    }
    if (distractors.length === 3) break;
  }
  let fallback = minVal;
  while (distractors.length < 3) {
    if (!used.has(fallback)) {
      used.add(fallback);
      distractors.push(fallback);
    }
    fallback += 9;
  }
  return shuffleCards([
    { value: correctVal, valid: true },
    ...distractors.map((value) => ({ value, valid: false }))
  ]);
}

export function runDay7Duel(root, state, finish) {
  const cfg = MINIGAME_BALANCE.day7_duel;
  const analytics = getCumulativeAnalytics(state);
  const cashTarget = ECONOMY_BALANCE.storyCashTarget;
  const grossProfitRp = analytics.totalRev - analytics.totalCogs;
  const maxQDur = cfg.durationPerQuestionSec;
  const readPauseDur = cfg.readPauseSec ?? 15;
  const feedbackReadMs = cfg.feedbackReadMs ?? 2800;

  let qIndex = 0;
  let correctCount = 0;
  let combo = 0;
  let timeLeft = maxQDur;
  let readPauseLeft = 0;
  let readPauseUsedThisRound = false;
  let hintOpenThisRound = false;
  let locked = false;
  let ended = false;
  let finishing = false;
  let rafId = 0;
  let timerInterval = null;
  let advanceTimeout = 0;
  let finishTimeout = 0;
  let lastTs = 0;
  let elapsed = 0;

  const realHpp = analytics.avgHppRatio;
  const realMargin = analytics.avgGrossMargin;
  const realSolvency = analytics.solvencyRatio;
  const totalQ = cfg.totalQuestions;

  const questions = [
    {
      title: `Ronde 1/${totalQ}: Porsi Modal Bahan`,
      bryanClaim: 'Modal bahan kedai ini boros, pasti habis buat belanja!',
      ratnaPrompt: 'Berapa persen Modal Bahan dibanding Total Omzet Anda?',
      formulaGuide: 'Bagi Modal Bahan dengan Total Omzet, lalu kalikan 100.',
      keyMetrics: [
        { label: 'Modal Bahan (HPP)', value: formatRp(analytics.totalCogs), tone: '#9E3A26' },
        { label: 'Total Omzet', value: formatRp(analytics.totalRev), tone: '#1F1108' }
      ],
      explainLine: `Modal Bahan ${formatRp(analytics.totalCogs)} ÷ Total Omzet ${formatRp(analytics.totalRev)} × 100 = ${realHpp}%.`,
      realAnswerText: `${realHpp}%`,
      cards: buildDistinctPercentOptions(realHpp, [27, -18, 44], 6, 96).map((opt, idx) => ({
        label: `Rasio Modal Bahan ${opt.value}%`,
        sub: `Perhitungan Catatan #${idx + 1}`,
        valid: opt.valid
      }))
    },
    {
      title: `Ronde 2/${totalQ}: Sisa Laba Kotor`,
      bryanClaim: 'Untung kotor kedai tua ini tipis banget, Bu Ratna.',
      ratnaPrompt: 'Berapa persen Margin Kotor dari Total Omzet kedai Anda?',
      formulaGuide: 'Bagi Laba Kotor dengan Total Omzet, lalu kalikan 100.',
      keyMetrics: [
        { label: 'Laba Kotor', value: formatRp(grossProfitRp), tone: '#1E6B52' },
        { label: 'Total Omzet', value: formatRp(analytics.totalRev), tone: '#1F1108' }
      ],
      explainLine: `Laba Kotor ${formatRp(grossProfitRp)} ÷ Total Omzet ${formatRp(analytics.totalRev)} × 100 = ${realMargin}%.`,
      realAnswerText: `${realMargin}%`,
      cards: buildDistinctPercentOptions(realMargin, [-28, -46, 22], 4, 96).map((opt, idx) => ({
        label: `Margin Kotor ${opt.value}%`,
        sub: `Perhitungan Catatan #${idx + 1}`,
        valid: opt.valid
      }))
    },
    {
      title: `Ronde 3/${totalQ}: Kesiapan Bayar Bank`,
      bryanClaim: 'Kas mereka belum jelas cukup buat cicilan bank.',
      ratnaPrompt: 'Berapa persen Saldo Kas Anda dibanding Target Cicilan?',
      formulaGuide: 'Bagi Saldo Kas Sekarang dengan Target Cicilan, lalu kalikan 100.',
      keyMetrics: [
        { label: 'Saldo Kas Sekarang', value: formatRp(state.kas), tone: '#7A4A10' },
        { label: 'Target Cicilan Bank', value: formatRp(cashTarget), tone: '#1D4E78' }
      ],
      explainLine: `Saldo Kas ${formatRp(state.kas)} ÷ Target Cicilan ${formatRp(cashTarget)} × 100 = ${realSolvency}%.`,
      realAnswerText: `${realSolvency}%`,
      cards: buildDistinctPercentOptions(realSolvency, [-34, 38, -58], 8, Math.max(240, realSolvency + 60)).map((opt, idx) => ({
        label: `Kesiapan Kas ${opt.value}%`,
        sub: `Perhitungan Catatan #${idx + 1}`,
        valid: opt.valid
      }))
    }
  ];

  // Courtroom animation, camera zoom, parallax & warm impact frame state
  let mouse = { x: STAGE_W / 2, y: STAGE_H / 2, inside: false };
  let camZoom = 1.0;
  let impactFrameMs = 0;
  let impactAccent = '#D9A441';
  let glassesGlintT = 0;

  const court = {
    awenWindup: 0,
    awenPointT: 0,
    bryanHitT: 0,
    bryanSmugT: 0,
    ratnaGavelT: 0, // 0..1 gavel slam arc
    cutIn: null, // { elapsed, duration, title }
    projectile: null, // { x, y, targetX, isFinal }
    smears: [], // { x1, y1, x2, y2, kind, life, maxLife, color }
    impacts: [], // { x, y, text, life, maxLife, big }
    mugSteam: []
  };

  function buildQuestionHtml(q) {
    return `
      <div class="mg7-round-head">
        <span class="mg7-round-title">
          ${renderMinigamePixelIcon('gavel', '', 15)}
          <span>${q.title}</span>
        </span>
        <span class="pixel-badge">PERTANYAAN</span>
      </div>
      <div class="mg7-bryan-line">
        <strong>Bryan:</strong> "${q.bryanClaim}"
      </div>
      <div class="mg7-ratna-line">
        <strong>Bu Ratna:</strong> "${q.ratnaPrompt}"
      </div>
    `;
  }

  function buildKeyDataHtml(q) {
    return q.keyMetrics
      .map(
        (m) => `
        <div class="mg7-key-item">
          <div class="mg7-key-label">
            <span>${m.label}</span>
            <span class="mg7-focus-pill">FOKUS</span>
          </div>
          <strong class="mg7-key-val" style="color:${m.tone};">${m.value}</strong>
        </div>`
      )
      .join('');
  }

  function buildCardsHtml(q) {
    return q.cards
      .map(
        (c, idx) => `
        <button class="duel-card" data-idx="${idx}" style="padding:11px 13px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:3px;">
            <div style="display:flex;align-items:center;gap:7px;font-family:var(--font-mono);font-size:16px;font-weight:700;color:var(--gold-bright);">
              ${renderMinigamePixelIcon('chart', '', 16)}
              <span>${c.label}</span>
            </div>
            <span class="mono" style="font-size:12px;padding:1px 5px;border:1px solid #6E3F2B;border-radius:3px;background:#1E2836;color:#F4DC9A;">[${idx + 1}]</span>
          </div>
          <div style="font-size:12px;color:var(--text-muted);">${c.sub}</div>
        </button>`
      )
      .join('');
  }

  // Mount outer shell & 60fps canvas ONCE (updating inner blocks per round without wiping root.innerHTML)
  root.innerHTML = `
    <div class="mg-stage-shell mg-pixel-shell" id="mg7-stage">
      <div class="mg-header">
        <div>
          <span class="pixel-badge danger">SIDANG BANK HARI 7</span>
          <h2 style="margin-top:6px;display:flex;align-items:center;gap:8px;">
            ${renderMinigamePixelIcon('gavel', '', 22)} Jawab Audit Data Meja Bank
          </h2>
        </div>
        <div class="mg-timer-box">
          ${renderMinigameComboMeter('mg7-combo')}
          <span id="mg7-score" class="pixel-badge gold">BENAR: 0 / ${questions.length}</span>
          <div id="mg7-timer" class="mg-timer">${timeLeft}s</div>
        </div>
      </div>
      ${renderMinigameTimerBar('mg7-tbar', 'cyan')}

      <div class="mg-canvas-frame" style="margin-bottom:8px;">
        <canvas id="mg7-stage-canvas" class="mg-canvas mg-stage-canvas" width="${STAGE_W}" height="${STAGE_H}"></canvas>
      </div>

      <div class="mg7-workspace">
        <div id="mg7-dialogue-wrap" class="mg7-question-card">
          ${buildQuestionHtml(questions[0])}
        </div>

        <div id="mg7-fin-snapshot" class="mg7-data-card">
          <div class="mg7-data-head">
            <strong style="display:flex;align-items:center;gap:6px;font-size:12.5px;color:#3E2212;">
              ${renderMinigamePixelIcon('journal', '', 15)}
              <span>DATA KUNCI RONDE INI</span>
            </strong>
            <div class="mg7-data-actions">
              <button id="mg7-hint-btn" type="button" class="mg7-tool-btn">
                ${renderMinigamePixelIcon('magnifier', '', 13)}
                <span>Buka Hint Rumus</span>
              </button>
              <button id="mg7-pause-btn" type="button" class="mg7-tool-btn">
                ${renderMinigamePixelIcon('pause', '', 13)}
                <span>Jeda Baca (${readPauseDur}s)</span>
              </button>
            </div>
          </div>

          <div id="mg7-key-data" class="mg7-key-grid">
            ${buildKeyDataHtml(questions[0])}
          </div>

          <div id="mg7-hint-box" class="mg7-hint-box hidden">
            ${renderMinigamePixelIcon('magnifier', '', 14)}
            <span id="mg7-hint-text">${questions[0].formulaGuide}</span>
          </div>

          <details id="mg7-full-data" class="mg7-full-data">
            <summary>Data Lengkap Neraca (5 Angka)</summary>
            <div class="mg7-full-grid">
              <div class="mg7-full-cell">
                <div>Total Omzet</div>
                <strong class="mono">${formatRp(analytics.totalRev)}</strong>
              </div>
              <div class="mg7-full-cell">
                <div>Modal Bahan (HPP)</div>
                <strong class="mono">${formatRp(analytics.totalCogs)}</strong>
              </div>
              <div class="mg7-full-cell">
                <div>Laba Kotor</div>
                <strong class="mono">${formatRp(grossProfitRp)}</strong>
              </div>
              <div class="mg7-full-cell">
                <div>Saldo Kas</div>
                <strong class="mono">${formatRp(state.kas)}</strong>
              </div>
              <div class="mg7-full-cell">
                <div>Target Cicilan</div>
                <strong class="mono">${formatRp(cashTarget)}</strong>
              </div>
            </div>
          </details>
        </div>
      </div>

      <div id="mg7-cards-wrap" class="duel-cards" style="margin-top:0;">
        ${buildCardsHtml(questions[0])}
      </div>

      <div id="mg7-feedback-box" class="mg7-feedback-box hidden"></div>
    </div>
  `;

  const stageEl = root.querySelector('#mg7-stage');
  const canvas = root.querySelector('#mg7-stage-canvas');
  const scoreEl = root.querySelector('#mg7-score');
  const timerEl = root.querySelector('#mg7-timer');
  const dialogueWrap = root.querySelector('#mg7-dialogue-wrap');
  const keyDataWrap = root.querySelector('#mg7-key-data');
  const hintBtn = root.querySelector('#mg7-hint-btn');
  const hintBox = root.querySelector('#mg7-hint-box');
  const hintTextEl = root.querySelector('#mg7-hint-text');
  const pauseBtn = root.querySelector('#mg7-pause-btn');
  const fullDataEl = root.querySelector('#mg7-full-data');
  const cardsWrap = root.querySelector('#mg7-cards-wrap');
  const feedbackBox = root.querySelector('#mg7-feedback-box');

  const scene = createThreeLayerScene(canvas, STAGE_W, STAGE_H, 'bank');
  const feel = createGameFeelEngine();

  const awenImg = getArtImage('portrait_awen');
  const ratnaImg = getArtImage('portrait_ratna');
  const bryanImg = getArtImage('portrait_bryan');

  function updatePauseBtnUi() {
    if (!pauseBtn) return;
    if (readPauseLeft > 0) {
      pauseBtn.classList.add('active');
      pauseBtn.disabled = false;
      pauseBtn.innerHTML = `${renderMinigamePixelIcon('pause', '', 13)}<span>Jeda: ${readPauseLeft}s (Lanjut)</span>`;
    } else if (readPauseUsedThisRound) {
      pauseBtn.classList.remove('active');
      pauseBtn.disabled = true;
      pauseBtn.innerHTML = `${renderMinigamePixelIcon('pause', '', 13)}<span>Jeda Terpakai</span>`;
    } else {
      pauseBtn.classList.remove('active');
      pauseBtn.disabled = false;
      pauseBtn.innerHTML = `${renderMinigamePixelIcon('pause', '', 13)}<span>Jeda Baca (${readPauseDur}s)</span>`;
    }
  }

  function toggleHintFormula() {
    if (ended || finishing || locked) return false;
    hintOpenThisRound = !hintOpenThisRound;
    if (hintBox) hintBox.classList.toggle('hidden', !hintOpenThisRound);
    if (hintBtn) {
      hintBtn.classList.toggle('active', hintOpenThisRound);
      hintBtn.innerHTML = `${renderMinigamePixelIcon('magnifier', '', 13)}<span>${hintOpenThisRound ? 'Tutup Hint Rumus' : 'Buka Hint Rumus'}</span>`;
    }
    sfx.click();
    return hintOpenThisRound;
  }

  function toggleReadPause() {
    if (ended || finishing || locked) return false;
    if (readPauseLeft > 0) {
      readPauseLeft = 0;
      updatePauseBtnUi();
      if (timerEl) timerEl.textContent = `${timeLeft}s`;
      sfx.click();
      return false;
    }
    if (readPauseUsedThisRound) return false;
    readPauseUsedThisRound = true;
    readPauseLeft = readPauseDur;
    updatePauseBtnUi();
    if (timerEl) timerEl.textContent = `JEDA ${readPauseLeft}s`;
    sfx.click();
    return true;
  }

  if (hintBtn) hintBtn.onclick = () => toggleHintFormula();
  if (pauseBtn) pauseBtn.onclick = () => toggleReadPause();

  function triggerCheckmateStrike(isFinalWin) {
    court.awenWindup = 1.0;
    glassesGlintT = 0.25;
    feel.triggerSquash('awen', 0.86, 1.15, 0.14);

    const launch = () => {
      if (ended) return;
      court.awenWindup = 0;
      court.awenPointT = 0.8;
      court.ratnaGavelT = 1.0;
      feel.triggerSquash('awen', 1.22, 0.82, 0.2);
      feel.triggerSquash('ratna', 1.16, 0.86, 0.22);
      sfx.stamp();
      sfx.animeCutIn();
      sfx.mgWhoosh(1);
      court.cutIn = {
        elapsed: 0,
        duration: 0.52,
        title: isFinalWin ? 'SKAKMAT FINAL!!' : 'SKAKMAT DATA!!'
      };
      court.projectile = {
        x: 202,
        y: 132,
        targetX: 626,
        isFinal: isFinalWin
      };
      // Vertical gavel slam smear over Bu Ratna's desk + horizontal shockwave smear
      court.smears.push({ x1: 410, y1: 68, x2: 410, y2: 122, kind: 'gavel', life: 0.22, maxLife: 0.22, color: '#F4DC9A' });
      court.smears.push({ x1: 202, y1: 132, x2: 364, y2: 128, kind: 'beam', life: 0.2, maxLife: 0.2, color: '#52B788' });
    };

    feel.scheduleAnticipation(45, launch);
    if (typeof window === 'undefined' || !window.requestAnimationFrame) launch();
  }

  function advanceToNextRound() {
    if (ended || finishing) return;
    clearTimeout(advanceTimeout);
    advanceTimeout = 0;
    locked = false;
    renderQuestionSlice();
  }

  function showRoundFeedback(q, isCorrect, isTimeout = false) {
    if (!feedbackBox) return;
    const isLast = qIndex >= questions.length;
    const heading = isTimeout
      ? `Waktu habis! Jawaban tepat: ${q.realAnswerText}.`
      : isCorrect
        ? `Tepat! Hasilnya memang ${q.realAnswerText}.`
        : `Belum pas. Jawaban tepat: ${q.realAnswerText}.`;
    feedbackBox.classList.remove('hidden', 'bad');
    if (!isCorrect) feedbackBox.classList.add('bad');
    feedbackBox.innerHTML = `
      <div>
        <strong>${heading}</strong>
        <div>Hitungan: ${q.explainLine}</div>
      </div>
      <button id="mg7-next-btn" type="button" class="btn ${isCorrect ? 'btn-primary' : 'btn-gold'}" style="padding:6px 12px;font-size:12.5px;flex-shrink:0;">
        ${isLast ? 'Lihat Hasil →' : 'Ronde Berikutnya →'}
      </button>
    `;
    const nextBtn = feedbackBox.querySelector('#mg7-next-btn');
    if (nextBtn) {
      nextBtn.onclick = () => {
        sfx.click();
        advanceToNextRound();
      };
    }
  }

  function submitAnswer(cardIdx) {
    if (ended || finishing || locked) return false;
    const q = questions[qIndex];
    if (!q || !q.cards[cardIdx]) return false;
    locked = true;
    readPauseLeft = 0;
    clearInterval(timerInterval);

    const card = q.cards[cardIdx];
    const btns = cardsWrap ? cardsWrap.querySelectorAll('.duel-card') : [];
    const btn = btns[cardIdx];
    const correctIdx = q.cards.findIndex((c) => c.valid);
    const correctBtn = btns[correctIdx];
    btns.forEach((b) => { b.disabled = true; });

    if (card.valid) {
      correctCount++;
      combo++;
      if (scoreEl) scoreEl.textContent = `BENAR: ${correctCount} / ${questions.length}`;
      updateMinigameComboMeter(root, 'mg7-combo', combo);
      sfx.mgCombo(combo);
      if (btn) {
        btn.style.borderColor = '#52B788';
        btn.style.background = 'rgba(46, 139, 106, 0.28)';
      }
      const isFinalWin = qIndex === questions.length - 1 && correctCount >= cfg.minCorrectToWin;
      triggerCheckmateStrike(isFinalWin);
      spawnMinigameFloatPop(stageEl, `DATA VALID! (${correctCount}/${questions.length})`, 'good');
    } else {
      combo = 0;
      updateMinigameComboMeter(root, 'mg7-combo', combo);
      court.bryanSmugT = 0.8;
      sfx.mgBuzz();
      feel.triggerDirectionalShake(10, 3, 0.26);
      feel.triggerSquash('bryan', 1.14, 0.88, 0.22);
      feel.spawnParticles(626, 134, 'bad', 10);
      feel.spawnFloatNumber(626, 98, 'MELESET!', '#FFB0B0', { size: 14 });
      triggerStageShake(stageEl, 'hard');
      spawnMinigameFloatPop(stageEl, 'HITUNGAN KURANG TEPAT!', 'bad');
      if (btn) {
        btn.style.borderColor = '#C93B3B';
        btn.style.background = 'rgba(201, 59, 59, 0.24)';
      }
      if (correctBtn) {
        correctBtn.style.borderColor = '#52B788';
      }
    }

    qIndex++;
    showRoundFeedback(q, card.valid, false);
    advanceTimeout = setTimeout(() => {
      advanceToNextRound();
    }, feedbackReadMs);
    return card.valid;
  }

  function handleQuestionTimeout() {
    if (ended || finishing || locked) return;
    const q = questions[qIndex];
    locked = true;
    readPauseLeft = 0;
    clearInterval(timerInterval);
    combo = 0;
    updateMinigameComboMeter(root, 'mg7-combo', combo);
    court.bryanSmugT = 0.8;
    sfx.mgBuzz();
    feel.triggerDirectionalShake(9, 3, 0.25);
    triggerStageShake(stageEl, 'hard');
    feel.spawnFloatNumber(410, 96, 'WAKTU SOAL HABIS!', '#FFB0B0', { size: 14 });
    spawnMinigameFloatPop(stageEl, 'WAKTU SOAL HABIS!', 'bad');
    qIndex++;
    if (q) showRoundFeedback(q, false, true);
    advanceTimeout = setTimeout(() => {
      advanceToNextRound();
    }, feedbackReadMs);
  }

  function renderQuestionSlice() {
    if (ended || finishing) return;
    if (qIndex >= questions.length) {
      finishing = true;
      clearInterval(timerInterval);
      const won = correctCount >= cfg.minCorrectToWin;
      if (won) {
        sfx.mgSuccess(2);
        impactFrameMs = 76;
        impactAccent = '#D9A441';
        feel.spawnParticles(410, 118, 'spark', 28);
        showMinigameOutcomeBanner(
          stageEl,
          true,
          `SKAKMAT ${correctCount}/${questions.length}! KLAIM BRYAN RUNTUH!`,
          'Bu Ratna mengesahkan pembukuan Kedai Kopi Hok Seng!'
        );
      } else {
        sfx.mgBuzz();
        triggerStageShake(stageEl, 'hard');
        showMinigameOutcomeBanner(
          stageEl,
          false,
          `VERIFIKASI GAGAL (${correctCount}/${questions.length})`,
          'Data gagal dipertahankan di hadapan Komite Bank Nusantara.'
        );
      }
      finishTimeout = setTimeout(() => endGame(won), 760);
      return;
    }

    const q = questions[qIndex];
    timeLeft = maxQDur;
    readPauseLeft = 0;
    readPauseUsedThisRound = false;
    hintOpenThisRound = false;
    updatePauseBtnUi();

    if (hintBox) hintBox.classList.add('hidden');
    if (hintTextEl) hintTextEl.textContent = q.formulaGuide;
    if (hintBtn) {
      hintBtn.classList.remove('active');
      hintBtn.innerHTML = `${renderMinigamePixelIcon('magnifier', '', 13)}<span>Buka Hint Rumus</span>`;
    }
    if (fullDataEl) fullDataEl.open = false;
    if (feedbackBox) {
      feedbackBox.classList.add('hidden');
      feedbackBox.classList.remove('bad');
      feedbackBox.innerHTML = '';
    }

    if (timerEl) {
      timerEl.textContent = `${timeLeft}s`;
      timerEl.classList.remove('urgent');
    }
    updateMinigameTimerBar(root, 'mg7-tbar', timeLeft, maxQDur, cfg.urgentSec);

    if (dialogueWrap && qIndex > 0) {
      dialogueWrap.innerHTML = buildQuestionHtml(q);
    }
    if (keyDataWrap && qIndex > 0) {
      keyDataWrap.innerHTML = buildKeyDataHtml(q);
    }

    if (cardsWrap) {
      if (qIndex > 0) {
        cardsWrap.innerHTML = buildCardsHtml(q);
      }
      cardsWrap.querySelectorAll('.duel-card').forEach((btn) => {
        btn.onclick = () => submitAnswer(Number(btn.dataset.idx));
      });
    }

    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (ended || finishing || locked) return;
      if (readPauseLeft > 0) {
        readPauseLeft--;
        updatePauseBtnUi();
        if (timerEl) {
          timerEl.textContent = readPauseLeft > 0 ? `JEDA ${readPauseLeft}s` : `${timeLeft}s`;
        }
        return;
      }
      timeLeft--;
      if (timerEl) {
        timerEl.textContent = `${timeLeft}s`;
        if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
      }
      updateMinigameTimerBar(root, 'mg7-tbar', timeLeft, maxQDur, cfg.urgentSec);
      if (timeLeft > 0 && timeLeft <= cfg.urgentSec) {
        sfx.mgHeartbeat(1 - timeLeft / Math.max(1, cfg.urgentSec));
      }
      if (timeLeft <= 0) {
        handleQuestionTimeout();
      }
    }, 1000);
  }

  // Pointer & Keyboard controls
  function getLogicalPoint(e) {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return null;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: ((e.clientX - r.left) / r.width) * STAGE_W,
      y: ((e.clientY - r.top) / r.height) * STAGE_H
    };
  }

  if (canvas) {
    canvas.onpointermove = (e) => {
      const p = getLogicalPoint(e);
      if (p) mouse = { x: p.x, y: p.y, inside: true };
    };
    canvas.onpointerleave = () => {
      mouse.inside = false;
    };
    // Deterministic test hooks
    canvas._day7Answer = (idx) => submitAnswer(idx);
    canvas._day7GetQuestions = () => questions;
    canvas._day7ToggleHint = () => toggleHintFormula();
    canvas._day7ToggleReadPause = () => toggleReadPause();
    canvas._day7ExpireQuestion = () => {
      timeLeft = 0;
      handleQuestionTimeout();
    };
    canvas._day7GetState = () => ({
      qIndex,
      correctCount,
      combo,
      timeLeft,
      readPauseLeft,
      hintOpenThisRound,
      ended,
      finishing
    });
  }

  const onKeyDown = (e) => {
    if (ended || finishing || locked) return;
    if (e.key >= '1' && e.key <= '4') {
      e.preventDefault();
      submitAnswer(Number(e.key) - 1);
    }
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKeyDown);
  }

  // ============================================================
  // 3-LAYER HI-BIT BANK HEARING ROOM RENDERERS (PALETTE: BANK)
  // ============================================================

  function drawBankCourtroomBg(ctx, W, H, cache) {
    const optBg = getMinigameArtImage('day7_duel', 'bg');
    if (optBg) {
      ctx.drawImage(optBg, 0, 0, W, H);
      return;
    }

    const baked = cache.getOrBake('day7_bank_courtroom_v1', W, H, (octx, ow, oh) => {
      // 1. Cold formal bank chamber backdrop (#1E2836 -> #2A394C) + Bayer dither
      const wallGrd = octx.createLinearGradient(0, 0, 0, oh);
      wallGrd.addColorStop(0, '#17202C');
      wallGrd.addColorStop(0.55, '#1E2836');
      wallGrd.addColorStop(1, '#263446');
      octx.fillStyle = wallGrd;
      octx.fillRect(0, 0, ow, oh);
      drawOrderedDither(octx, 0, 0, ow, 52, '#0F1722', 0.35, 2);

      // 2. Tall arched Bank Nusantara windows with cold steel-blue light shafts (#90B4D8)
      for (const wx of [118, 616]) {
        octx.fillStyle = WARM_OUTLINE.night;
        octx.fillRect(wx - 4, 14, 92, 114);
        octx.fillStyle = '#334B69';
        octx.fillRect(wx, 18, 84, 106);
        octx.fillStyle = '#6E95BC';
        octx.fillRect(wx + 6, 24, 72, 94);
        octx.fillStyle = '#A8CBE8';
        octx.fillRect(wx + 12, 30, 26, 34);
        // Window mullions
        octx.fillStyle = '#1E2836';
        octx.fillRect(wx + 40, 18, 4, 106);
        octx.fillRect(wx, 68, 84, 4);
        // Slanted cool window light beam
        octx.fillStyle = 'rgba(144, 180, 216, 0.09)';
        octx.beginPath();
        octx.moveTo(wx, 124);
        octx.lineTo(wx + 84, 124);
        octx.lineTo(wx + 132, oh);
        octx.lineTo(wx - 28, oh);
        octx.closePath();
        octx.fill();
      }

      // 3. Mahogany 3-tone wainscoted wood paneling along back wall
      octx.fillStyle = WARM_OUTLINE.primary;
      octx.fillRect(0, 106, ow, oh - 106);
      octx.fillStyle = '#4E2B1E';
      octx.fillRect(0, 110, ow, oh - 110);
      octx.fillStyle = '#6E3F2B';
      octx.fillRect(0, 110, ow, 8); // Upper wood molding highlight
      for (let px = 20; px < ow - 20; px += 86) {
        octx.fillStyle = '#3B1F15';
        octx.fillRect(px, 124, 74, 48);
        octx.fillStyle = '#5E3424';
        octx.fillRect(px + 3, 127, 68, 42);
      }

      // 4. Center Bank Nusantara Crest Plaque behind Bu Ratna
      drawWarmPixelFrame(octx, 326, 12, 168, 42, { fill: '#2B1A15', bevel: '#D9A441', shadow: false });
      octx.fillStyle = '#F4DC9A';
      octx.font = '800 10.5px "JetBrains Mono", Consolas, monospace';
      octx.textAlign = 'center';
      octx.fillText('BANK NUSANTARA', 410, 30);
      octx.fillStyle = '#90B4D8';
      octx.font = '700 9px "JetBrains Mono", Consolas, monospace';
      octx.fillText('SIDANG KOMITE KREDIT', 410, 44);

      // 5. Elevated Center Judge Bench (Mahogany 3-tone)
      octx.fillStyle = WARM_OUTLINE.shadowCool;
      octx.fillRect(312, 128, 198, 50);
      drawWarmPixelFrame(octx, 314, 122, 192, 52, { fill: '#4E2B1E', border: WARM_OUTLINE.primary, bevel: '#8C5338', shadow: false });
      octx.fillStyle = '#D9A441';
      octx.fillRect(326, 134, 168, 3);
      // Sounding block on bench
      octx.fillStyle = WARM_OUTLINE.primary;
      octx.fillRect(396, 116, 28, 8);
      octx.fillStyle = '#8C5338';
      octx.fillRect(398, 117, 24, 5);

      // 6. Left (Awen) & Right (Bryan) Opposing Counsel Desks (3-tone mahogany + green banker lamps)
      const drawCounselDesk = (dx, lampSide) => {
        octx.fillStyle = WARM_OUTLINE.shadowCool;
        octx.fillRect(dx - 2, 162, 232, 54);
        drawWarmPixelFrame(octx, dx, 158, 228, 56, { fill: '#4E2B1E', border: WARM_OUTLINE.primary, bevel: '#8C5338', shadow: false });
        octx.fillStyle = '#6E3F2B';
        octx.fillRect(dx + 6, 162, 216, 10);
        // Classic green banker desk lamp
        const lx = lampSide === 'right' ? dx + 178 : dx + 22;
        octx.fillStyle = WARM_OUTLINE.primary;
        octx.fillRect(lx, 140, 28, 18);
        octx.fillStyle = '#1E5C48';
        octx.fillRect(lx + 2, 142, 24, 10);
        octx.fillStyle = '#52B788';
        octx.fillRect(lx + 4, 143, 20, 3);
        octx.fillStyle = '#D9A441';
        octx.fillRect(lx + 11, 152, 6, 8);
        octx.fillStyle = '#F4DC9A';
        octx.fillRect(lx + 4, 150, 20, 3);
      };
      drawCounselDesk(56, 'right');
      drawCounselDesk(536, 'left');

      // 7. Clerk's ceramic coffee mug on left desk edge
      octx.fillStyle = WARM_OUTLINE.primary;
      octx.fillRect(72, 144, 14, 15);
      octx.fillStyle = '#F4E7CB';
      octx.fillRect(74, 146, 10, 11);
      octx.fillStyle = '#4A2B18';
      octx.fillRect(75, 147, 8, 4);
    });

    if (baked) ctx.drawImage(baked, 0, 0);
  }

  function drawCourtCharacter(ctx, id, x, y, t, opts = {}) {
    const ix = snapPx(x);
    const iy = snapPx(y);
    const sq = feel.sampleSquash(id);
    const bob = Math.floor(t * 3.5 + (id === 'bryan' ? 1 : 0)) % 2 === 0 ? 0 : -1;

    ctx.save();
    ctx.translate(ix, iy + 26);
    if (opts.recoil) {
      ctx.rotate(0.18 * opts.recoil);
      ctx.scale(1.14, 0.86);
    } else {
      ctx.scale(sq.sx, sq.sy);
    }
    ctx.translate(0, -26 + bob);

    const drewCustom = drawCustomFullBodySprite(ctx, id, 0, 24, {
      state: opts.active ? 'work' : 'idle',
      walkPhase: t * 5,
      targetHeight: 58,
      flipX: id === 'bryan'
    });

    if (!drewCustom) {
      if (id === 'awen') {
        const lean = opts.pointing ? 7 : opts.windup ? -5 : 0;
        ctx.translate(lean, 0);
        // 3-tone neat batik/barista shirt + ledger folder + warm brass rim light
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(-14, -6, 28, 30);
        ctx.fillStyle = '#F4E7CB';
        ctx.fillRect(-12, -4, 24, 26);
        ctx.fillStyle = '#246E54';
        ctx.fillRect(-8, -2, 16, 24);
        ctx.fillStyle = '#389674';
        ctx.fillRect(-6, 0, 6, 20);
        // Pointing arm with audit binder
        const ax = opts.pointing ? 14 : 9;
        ctx.fillStyle = '#F2C6A0';
        ctx.fillRect(ax, -2, 10, 6);
        ctx.fillStyle = '#D9A441';
        ctx.fillRect(ax + 6, -6, 8, 10);
        // Head + glasses
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(-12, -28, 24, 22);
        ctx.fillStyle = '#F2C6A0';
        ctx.fillRect(-10, -24, 20, 16);
        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(-11, -28, 22, 7);
        ctx.fillStyle = '#F4DC9A';
        ctx.fillRect(9, -24, 2, 14); // Key lamp rim light
        // Glasses
        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(-7, -19, 7, 5);
        ctx.fillRect(2, -19, 7, 5);
        ctx.fillStyle = '#BAE6FD';
        ctx.fillRect(-6, -18, 5, 3);
        ctx.fillRect(3, -18, 5, 3);
        if (glassesGlintT > 0) {
          ctx.fillStyle = '#FFF9E4';
          ctx.fillRect(4, -22, 2, 10);
          ctx.fillRect(0, -18, 10, 2);
        }
      } else if (id === 'ratna') {
        // Presiding bank director Bu Ratna (navy blazer + gold brooch + wooden gavel)
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(-15, -4, 30, 28);
        ctx.fillStyle = '#1D3557';
        ctx.fillRect(-13, -2, 26, 24);
        ctx.fillStyle = '#2B4C7E';
        ctx.fillRect(-11, -2, 8, 22);
        ctx.fillStyle = '#F4E7CB';
        ctx.fillRect(-4, -2, 8, 14);
        ctx.fillStyle = '#D9A441';
        ctx.fillRect(-2, 4, 4, 4);
        // Head + neat bun
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(-11, -26, 22, 22);
        ctx.fillStyle = '#F0C09A';
        ctx.fillRect(-9, -22, 18, 16);
        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(-10, -27, 20, 7);
        ctx.fillRect(-5, -31, 10, 5);
        // Eyes
        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(-5, -16, 3, 3);
        ctx.fillRect(2, -16, 3, 3);
        // Physical wooden gavel in right hand (lifts & slams!)
        const gavelAng = opts.gavelT > 0.55 ? -0.9 : opts.gavelT > 0 ? 0.5 : -0.15;
        ctx.save();
        ctx.translate(14, 2);
        ctx.rotate(gavelAng);
        ctx.fillStyle = WARM_OUTLINE.primary;
        ctx.fillRect(-2, -18, 6, 20);
        ctx.fillRect(-9, -24, 18, 10);
        ctx.fillStyle = '#8C5338';
        ctx.fillRect(0, -16, 2, 16);
        ctx.fillStyle = '#6E3F2B';
        ctx.fillRect(-7, -22, 14, 6);
        ctx.fillStyle = '#D9A441';
        ctx.fillRect(-5, -22, 2, 6);
        ctx.fillRect(3, -22, 2, 6);
        ctx.restore();
      } else {
        // Bryan (slick magenta-accented blazer + shades + cold blue rim light)
        ctx.fillStyle = WARM_OUTLINE.night;
        ctx.fillRect(-15, -6, 30, 30);
        ctx.fillStyle = '#2B2338';
        ctx.fillRect(-13, -4, 26, 26);
        ctx.fillStyle = '#47365B';
        ctx.fillRect(-13, -4, 6, 26);
        ctx.fillStyle = '#D94E8A';
        ctx.fillRect(-3, -2, 6, 18); // Flashy tie
        // Head + slicked hair + cold rim highlight
        ctx.fillStyle = WARM_OUTLINE.night;
        ctx.fillRect(-12, -28, 24, 22);
        ctx.fillStyle = '#E8B796';
        ctx.fillRect(-10, -24, 20, 16);
        ctx.fillStyle = '#2A1A14';
        ctx.fillRect(-11, -29, 22, 8);
        ctx.fillStyle = '#90B4D8';
        ctx.fillRect(-10, -24, 2, 14); // Cold steel rim light
        if (opts.recoil > 0) {
          // Shocked sweat & wide eyes when checkmated!
          ctx.fillStyle = '#FFF5DC';
          ctx.fillRect(-8, -19, 6, 6);
          ctx.fillRect(2, -19, 6, 6);
          ctx.fillStyle = '#2A1A14';
          ctx.fillRect(-6, -17, 2, 2);
          ctx.fillRect(4, -17, 2, 2);
          ctx.fillStyle = '#7DD3FC';
          ctx.fillRect(10, -22, 3, 6);
        } else {
          ctx.fillStyle = '#1D1D2E';
          ctx.fillRect(-9, -19, 8, 5);
          ctx.fillRect(1, -19, 8, 5);
          ctx.fillStyle = '#D94E8A';
          ctx.fillRect(-7, -18, 3, 1);
          ctx.fillRect(3, -18, 3, 1);
        }
      }
    }
    ctx.restore();
  }

  function drawForegroundParallax(ctx, W, H, t) {
    const px = ((mouse.x / W) - 0.5) * -14;
    const py = ((mouse.y / H) - 0.5) * -6;
    const optFg = getMinigameArtImage('day7_duel', 'fg');
    if (optFg) {
      ctx.drawImage(optFg, snapPx(px), snapPx(py), W, H);
      return;
    }
    ctx.save();
    ctx.translate(snapPx(px), snapPx(py));
    // Dark mahogany foreground pillars at left/right edges + subtle overhead drapery
    ctx.fillStyle = 'rgba(24, 16, 18, 0.84)';
    ctx.fillRect(-8, -8, 22, H + 16);
    ctx.fillRect(W - 14, -8, 22, H + 16);
    ctx.fillStyle = 'rgba(78, 43, 30, 0.45)';
    ctx.fillRect(12, -8, 4, H + 16);
    ctx.fillRect(W - 16, -8, 4, H + 16);
    // Stacked legal folders silhouette at bottom corners
    ctx.fillStyle = 'rgba(30, 20, 18, 0.86)';
    ctx.fillRect(10, H - 18, 58, 22);
    ctx.fillRect(W - 68, H - 18, 58, 22);
    ctx.restore();
  }

  function loop(ts) {
    if (ended) return;
    const rawDt = lastTs ? Math.min(0.06, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    const simDt = feel.step(rawDt);
    elapsed += simDt;

    if (impactFrameMs > 0) impactFrameMs = Math.max(0, impactFrameMs - rawDt * 1000);
    if (glassesGlintT > 0) glassesGlintT = Math.max(0, glassesGlintT - rawDt);
    if (court.awenPointT > 0) court.awenPointT = Math.max(0, court.awenPointT - simDt);
    if (court.bryanHitT > 0) court.bryanHitT = Math.max(0, court.bryanHitT - simDt);
    if (court.bryanSmugT > 0) court.bryanSmugT = Math.max(0, court.bryanSmugT - simDt);
    if (court.ratnaGavelT > 0) court.ratnaGavelT = Math.max(0, court.ratnaGavelT - rawDt * 2.2);

    if (court.cutIn) {
      court.cutIn.elapsed += rawDt;
      if (court.cutIn.elapsed >= court.cutIn.duration) court.cutIn = null;
    }

    // Rising coffee steam from clerk mug
    if (Math.random() < simDt * 4.5) {
      court.mugSteam.push({ x: 76 + Math.random() * 6, y: 142, vx: 2 + Math.random() * 4, vy: -14 - Math.random() * 6, life: 1 });
    }
    for (let i = court.mugSteam.length - 1; i >= 0; i--) {
      const p = court.mugSteam[i];
      p.life -= simDt * 1.1;
      p.x += p.vx * simDt;
      p.y += p.vy * simDt;
      if (p.life <= 0) court.mugSteam.splice(i, 1);
    }

    for (let i = court.smears.length - 1; i >= 0; i--) {
      court.smears[i].life -= rawDt;
      if (court.smears[i].life <= 0) court.smears.splice(i, 1);
    }

    // Audit shockwave projectile hitting Bryan's counsel desk
    if (court.projectile) {
      court.projectile.x += rawDt * 1500;
      if (court.projectile.x >= court.projectile.targetX) {
        const proj = court.projectile;
        court.projectile = null;
        court.bryanHitT = proj.isFinal ? 1.3 : 0.85;
        sfx.hit();
        feel.triggerHitstop(proj.isFinal ? 82 : 64);
        feel.triggerDirectionalShake(proj.isFinal ? 13 : 9, -3, proj.isFinal ? 0.3 : 0.22);
        feel.triggerSquash('bryan', 1.25, 0.76, 0.28);
        feel.spawnParticles(626, 134, 'spark', proj.isFinal ? 24 : 15);
        feel.spawnParticles(626, 144, 'paper', 10);
        impactFrameMs = proj.isFinal ? 78 : 58;
        impactAccent = proj.isFinal ? '#D9A441' : '#52B788';
        court.impacts.push({
          x: 626,
          y: 100,
          text: proj.isFinal ? 'SKAKMAT!' : 'VALID!',
          life: 0.9,
          maxLife: 0.9,
          big: proj.isFinal
        });
      }
    }

    // Smooth camera zoom when combo >= 2 or timeLeft < 10s
    const targetZoom = combo >= 2 || timeLeft < 10 ? 1.048 : 1.0;
    camZoom += (targetZoom - camZoom) * Math.min(1, rawDt * 5.2);

    const criticalIntensity = timeLeft <= cfg.urgentSec ? 1 - Math.max(0, timeLeft) / Math.max(1, cfg.urgentSec) : 0;

    scene.render(elapsed, {
      feel,
      atmosphere: {
        godRays: true,
        dust: true,
        bokeh: false,
        lanterns: [
          { x: 248, y: 150, r: 96, color: 'rgba(244, 220, 154, 0.34)', phase: 0.1 },
          { x: 572, y: 150, r: 96, color: 'rgba(244, 220, 154, 0.30)', phase: 1.2 },
          { x: 410, y: 112, r: 112, color: 'rgba(244, 220, 154, 0.24)', phase: 0.6 }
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
        drawBankCourtroomBg(ctx, W, H, cache);
        for (const sp of court.mugSteam) {
          ctx.fillStyle = `rgba(244, 231, 203, ${(sp.life * 0.45).toFixed(2)})`;
          ctx.fillRect(snapPx(sp.x), snapPx(sp.y), 3, 3);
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

        if (court.bryanHitT > 0 || court.projectile) {
          drawAnimeSpeedLines(ctx, W, H, 626, 134, t, 'rgba(244, 220, 154, 0.32)', 30, 0.2);
        }

        // Bu Ratna presiding at center bench
        drawCourtCharacter(ctx, 'ratna', 410, 100, t, { gavelT: court.ratnaGavelT, active: court.ratnaGavelT > 0 });
        // Awen (left counsel) & Bryan (right counsel)
        drawCourtCharacter(ctx, 'awen', 166, 138, t, {
          pointing: court.awenPointT > 0,
          windup: court.awenWindup > 0,
          active: court.awenPointT > 0
        });
        drawCourtCharacter(ctx, 'bryan', 644 + (court.bryanHitT > 0 ? Math.sin(t * 58) * 5 : 0), 138, t, {
          recoil: Math.min(1, court.bryanHitT * 1.4),
          active: court.bryanSmugT > 0
        });

        if (court.bryanHitT > 0) {
          drawOrbitingStars(ctx, 644, 96, 28, 8, t, 3);
        }

        // Mahogany portrait medallions in top corners + round plaque
        drawWarmPixelFrame(ctx, 22, 12, 48, 48, { fill: '#1E2836', bevel: '#52B788', shadow: false });
        if (awenImg) ctx.drawImage(awenImg, 25, 15, 42, 42);
        drawWarmPixelFrame(ctx, W - 70, 12, 48, 48, { fill: '#1E2836', bevel: court.bryanHitT > 0 ? '#C93B3B' : '#D94E8A', shadow: false });
        if (bryanImg) ctx.drawImage(bryanImg, W - 67, 15, 42, 42);

        // Nameplate badges over desks
        drawWarmPixelFrame(ctx, 114, 174, 108, 22, { fill: '#1E3A2F', bevel: '#52B788', shadow: false });
        ctx.fillStyle = '#C9FFE2';
        ctx.font = '800 10.5px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('AWEN • HOK SENG', 168, 189);

        drawWarmPixelFrame(ctx, 590, 174, 112, 22, { fill: '#3A1E2F', bevel: '#D94E8A', shadow: false });
        ctx.fillStyle = '#FBCFE8';
        ctx.fillText('BRYAN • PENGGUGAT', 646, 189);

        // Smear motion lines (gavel slam + audit beam)
        for (const sm of court.smears) {
          const p = Math.max(0, sm.life / sm.maxLife);
          ctx.save();
          ctx.globalAlpha = p * 0.85;
          ctx.strokeStyle = sm.color;
          ctx.lineWidth = sm.kind === 'gavel' ? 8 * p : 6 * p;
          ctx.beginPath();
          ctx.moveTo(sm.x1, sm.y1);
          ctx.lineTo(sm.x2, sm.y2);
          ctx.stroke();
          ctx.restore();
        }

        // Flying Audit Gavel/Chart Projectile
        if (court.projectile) {
          const px = snapPx(court.projectile.x);
          const py = snapPx(court.projectile.y);
          ctx.save();
          const trGrd = ctx.createLinearGradient(px - 104, py, px, py);
          trGrd.addColorStop(0, 'rgba(82, 183, 136, 0)');
          trGrd.addColorStop(0.6, 'rgba(217, 164, 65, 0.78)');
          trGrd.addColorStop(1, 'rgba(255, 245, 220, 0.96)');
          ctx.fillStyle = trGrd;
          ctx.fillRect(px - 104, py - 8, 104, 16);
          drawComicStarburst(ctx, px, py, 20, 10, 8, '#F4DC9A', '#52B788');
          drawMinigamePixelIcon(ctx, 'gavel', px, py, 20);
          ctx.restore();
        }

        // Impact text starbursts
        for (let i = court.impacts.length - 1; i >= 0; i--) {
          const im = court.impacts[i];
          im.life -= rawDt;
          im.y -= 18 * rawDt;
          const r = Math.max(0, im.life / im.maxLife);
          ctx.save();
          ctx.globalAlpha = Math.min(1, r * 1.4);
          if (r > 0.3) {
            drawComicStarburst(ctx, im.x, im.y + 8, im.big ? 52 : 36, im.big ? 24 : 18, 10, '#F4DC9A', '#C93B3B');
          }
          ctx.font = `bold ${im.big ? 15 : 12}px "Press Start 2P", monospace`;
          ctx.textAlign = 'center';
          ctx.fillStyle = WARM_OUTLINE.primary;
          ctx.fillText(im.text, snapPx(im.x) + 2, snapPx(im.y) + 14);
          ctx.fillStyle = '#FFF9EB';
          ctx.fillText(im.text, snapPx(im.x), snapPx(im.y) + 12);
          ctx.restore();
          if (im.life <= 0) court.impacts.splice(i, 1);
        }

        // Diagonal anime cut-in on valid checkmate
        if (court.cutIn) {
          drawAnimeCutIn(ctx, W, H, court.cutIn.elapsed / court.cutIn.duration, {
            portraitImg: awenImg,
            title: court.cutIn.title,
            subtitle: 'AWEN • AUDIT DATA BANK',
            accent: '#F4DC9A',
            bgStart: '#1E2836',
            bgEnd: '#1E5C48',
            flash: false
          });
        }

        ctx.restore();
      },
      drawFg: (ctx, W, H, t) => {
        drawForegroundParallax(ctx, W, H, t);
        if (combo >= 2) {
          drawDiegeticComboMeter(ctx, 118, 42, combo);
        }
        // Short warm monochrome-accent impact frame on checkmate / gavel verdict
        if (impactFrameMs > 0) {
          const alpha = Math.min(0.82, impactFrameMs / 75);
          ctx.save();
          ctx.fillStyle = `rgba(24, 34, 48, ${(alpha * 0.7).toFixed(2)})`;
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

    rafId = requestAnimationFrame(loop);
  }

  function endGame(won) {
    if (ended) return;
    ended = true;
    clearInterval(timerInterval);
    clearTimeout(advanceTimeout);
    clearTimeout(finishTimeout);
    cancelAnimationFrame(rafId);
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('keydown', onKeyDown);
    }
    finish(won, {
      headline: won
        ? `SKAKMAT ${correctCount}/${questions.length}! Klaim Bryan Hancur Total!`
        : `Skor Audit ${correctCount}/${questions.length}. Gagal Verifikasi di Depan Bank!`
    });
  }

  renderQuestionSlice();
  rafId = requestAnimationFrame(loop);
}
