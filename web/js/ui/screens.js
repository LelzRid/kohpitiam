// KOHPITIAM — Steam-Grade Full-Bleed Home Screen, RPG Cutscenes, Ending Epilogue & 11-Ending Gallery

import { ENDING_BALANCE } from '../config/balanceConfig.js';
import { ENDINGS, getUnlockedEndings } from '../data/endings.js';
import { ACHIEVEMENTS, getUnlockedAchievements } from '../data/achievements.js';
import { clearSave, formatRp, getTotalBankDebt, loadGame, resetAllTutorials } from '../engine/state.js';
import {
  escapeHtml,
  fetchScoreboard,
  formatFailReasonBadge,
  getCachedTopScore,
  getLastPlayerName,
  submitEndlessScore
} from '../engine/scoreboardApi.js';
import { getArtImage, getKeyCgImage, renderPixelIconHtml } from '../render/pixelArtAtlas.js';
import {
  drawAnamorphicGlint,
  drawAnimeAtmosphereOverlay,
  drawCinemaBackdrop,
  drawCinemaBokeh,
  drawCinemaVignette,
  drawForegroundParallax,
  drawKeyCgFrame
} from '../render/cinemaDirector.js';
import { drawAnimatedStudioCutout } from '../render/spriteSheetEngine.js';
import { getCutsceneScript, playCutscene, stopActiveCutscene } from './cutsceneEngine.js';
import { sfx } from '../engine/audio.js';

let titleRaf = 0;
let endingRaf = 0;

export function stopTitlePreview() {
  if (titleRaf) {
    cancelAnimationFrame(titleRaf);
    titleRaf = 0;
  }
  if (endingRaf) {
    cancelAnimationFrame(endingRaf);
    endingRaf = 0;
  }
}

export function renderTitleScreen(container, callbacks) {
  stopTitlePreview();
  const saved = loadGame();
  const unlocked = getUnlockedEndings();
  const unlockedAch = getUnlockedAchievements();
  const bestEndless = getCachedTopScore();

  container.innerHTML = `
    <div class="steam-home">
      <canvas id="home-bg-canvas" class="home-bg-canvas" width="1280" height="720"></canvas>
      <div class="home-vignette"></div>

      <div class="home-content">
        <div class="home-logo-block">
          <div class="home-eyebrow">EDISI REALITAS USAHA INDONESIA</div>
          <h1 class="home-title">KOHPITIAM</h1>
          <div class="home-tagline">The Business Analyst Tycoon</div>
        </div>

        <nav class="home-menu">
          ${
            saved
              ? `<button id="btn-continue" class="home-btn home-btn-continue">
                  <span>▶ LANJUTKAN</span>
                  <small>${saved.mode === 'sandbox' ? `Mode Endless • Skor ${(saved.endlessScore || 0).toLocaleString('id-ID')}` : 'Story Mode'} • Hari ${Math.min(saved.mode === 'sandbox' ? 999 : 7, (saved.history?.length || 0) + 1)}</small>
                </button>`
              : ''
          }
          <button id="btn-new-story" class="home-btn home-btn-primary">
            <span>📖 STORY MODE</span>
            <small>7 Hari Selamatkan Kedai Hok Seng • 11 Ending</small>
          </button>
          <button id="btn-new-sandbox" class="home-btn home-btn-gold">
            <span>🔥 MODE ENDLESS / SANDBOX (HARDCORE)</span>
            <small id="home-endless-sub">${bestEndless ? `Juara #1: ${escapeHtml(bestEndless.playerName || 'Pemain')} — 🏆 ${bestEndless.score.toLocaleString('id-ID')} (${bestEndless.rank}, ${bestEndless.days} Hari)` : 'Lebih Susah • Krisis Acak 30% • Catat Skor ke Database!'}</small>
          </button>
          <div class="home-sub-row">
            <button id="btn-open-scoreboard" class="home-btn-mini" style="border-color:rgba(255,209,102,0.5);color:#ffe28a;">🏅 Papan Skor Endless</button>
            <button id="btn-open-gallery" class="home-btn-mini">🏆 Trofi (${unlockedAch.length}/12) & Ending (${unlocked.length}/11)</button>
            <button id="btn-home-audio" class="home-btn-mini">${sfx.muted ? '🔇 Musik: MATI' : '🔊 Musik: AKTIF'}</button>
            <button id="btn-home-reset-tut" class="home-btn-mini" title="Ulangi semua panduan tutorial dari awal">↺ Reset Tutorial</button>
            ${saved ? `<button id="btn-reset-save" class="home-btn-mini" title="Hapus data simpanan saat ini">🗑️ Reset</button>` : ''}
          </div>
        </nav>

        <div class="home-footer-note">
          32-Bit Pixel Art • Tekan <strong>TAB</strong> kapan saja untuk Dashboard Analisis Bisnis
        </div>
      </div>
    </div>
  `;

  // Full-bleed slow cinematic pan of 32-bit Jl. Pecinan Raya at Dawn + glowing particles!
  const bgCanvas = container.querySelector('#home-bg-canvas');
  const ctx = bgCanvas.getContext('2d');
  const startTs = performance.now();

  const motes = [];
  for (let i = 0; i < 36; i++) {
    motes.push({
      x: Math.random() * 1280,
      y: Math.random() * 720,
      r: 1.5 + Math.random() * 2.5,
      spd: 12 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2
    });
  }

  function anim(ts) {
    if (!container.classList.contains('active')) return;
    const t = (ts - startTs) / 1000;
    const img = getArtImage('bg_street');

    ctx.clearRect(0, 0, 1280, 720);
    if (img) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const zoom = 1.07 + Math.sin(t * 0.2) * 0.02;
      const dw = 1280 * zoom;
      const dh = 720 * zoom;
      const dx = (1280 - dw) / 2 + Math.sin(t * 0.14) * 20;
      const dy = (720 - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = '#141a17';
      ctx.fillRect(0, 0, 1280, 720);
    }

    // Warm animated lantern light shimmer & golden floating dawn fireflies
    const lanternPulse = 0.12 + Math.abs(Math.sin(t * 2.2)) * 0.08;
    const g1 = ctx.createRadialGradient(290, 400, 10, 290, 400, 190);
    g1.addColorStop(0, `rgba(255, 195, 90, ${lanternPulse})`);
    g1.addColorStop(1, 'rgba(255, 195, 90, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(80, 180, 420, 420);

    for (const m of motes) {
      const mx = (m.x + Math.sin(t * 0.6 + m.phase) * 24 + 1280) % 1280;
      const my = (m.y - t * m.spd + 7200) % 720;
      ctx.fillStyle = `rgba(255, 224, 145, ${0.35 + Math.sin(t * 3 + m.phase) * 0.25})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    titleRaf = requestAnimationFrame(anim);
  }
  titleRaf = requestAnimationFrame(anim);

  const confirmStart = (mode) => {
    if (saved && !window.confirm('Mulai permainan baru akan menimpa progres tersimpan saat ini. Lanjutkan?')) {
      return;
    }
    sfx.ensureContext();
    sfx.startBgm();
    sfx.serve();
    stopTitlePreview();
    callbacks.onNewGame(mode);
  };

  container.querySelector('#btn-new-story').onclick = () => confirmStart('story');
  container.querySelector('#btn-new-sandbox').onclick = () => confirmStart('sandbox');

  const resetBtn = container.querySelector('#btn-reset-save');
  if (resetBtn) {
    resetBtn.onclick = () => {
      if (window.confirm('Hapus data simpanan permainan saat ini?')) {
        clearSave();
        sfx.click();
        renderTitleScreen(container, callbacks);
      }
    };
  }

  const contBtn = container.querySelector('#btn-continue');
  if (contBtn) {
    contBtn.onclick = () => {
      sfx.ensureContext();
      sfx.startBgm();
      sfx.click();
      stopTitlePreview();
      callbacks.onContinue();
    };
  }

  const sbBtn = container.querySelector('#btn-open-scoreboard');
  if (sbBtn && callbacks.onOpenScoreboard) {
    sbBtn.onclick = () => {
      sfx.click();
      callbacks.onOpenScoreboard();
    };
  }

  // Refresh live #1 Champion name & score from SQLite Database asynchronously
  fetchScoreboard(1).then((res) => {
    const subEl = container.querySelector('#home-endless-sub');
    if (subEl && res?.scores?.length > 0) {
      const top = res.scores[0];
      subEl.textContent = `Juara #1: ${top.playerName} — 🏆 ${Number(top.score).toLocaleString('id-ID')} (${top.rank}, ${top.days} Hari • ${res.totalCount} pemain)`;
    }
  });

  container.querySelector('#btn-open-gallery').onclick = () => {
    sfx.click();
    callbacks.onOpenGallery();
  };

  container.querySelector('#btn-home-audio').onclick = (e) => {
    const muted = sfx.toggleMute();
    e.currentTarget.textContent = muted ? 'Musik: OFF' : 'Musik: ON';
    const topAudio = document.getElementById('btn-audio');
    if (topAudio) {
      topAudio.innerHTML = renderPixelIconHtml(muted ? 'sound_off' : 'sound_on', muted ? 'Mati' : 'Aktif', 16);
    }
  };

  const resetTutHomeBtn = container.querySelector('#btn-home-reset-tut');
  if (resetTutHomeBtn) {
    resetTutHomeBtn.onclick = () => {
      const existingSave = loadGame();
      resetAllTutorials(existingSave || null);
      sfx.click();
      callbacks?.toast?.('Semua panduan tutorial direset dari awal.', 'good');
    };
  }
}

export function renderStoryScreen(container, state, onProceed, customKey = null, onStateChanged = () => {}) {
  stopActiveCutscene();
  const script = customKey
    ? getCutsceneScript(customKey, 'story')
    : getCutsceneScript(state.day, state.mode);
  playCutscene(container, script, state, onProceed, onStateChanged);
}

export function renderEndingScreen(container, state, ending, callbacks) {
  const unlocked = getUnlockedEndings();
  const totalDebt = getTotalBankDebt(state);
  const netKas = (state.kas || 0) - totalDebt;

  container.innerHTML = `
    <div class="ending-shell">
      <div class="ending-hero">
        <div>
          <span class="pixel-badge ${ending.badgeClass}">ENDING ${ending.id} / 11 • ${ending.category.toUpperCase()}</span>
          <h1 style="margin:12px 0 4px;font-size:28px;color:var(--gold-bright);">"${ending.name}"</h1>
          <div style="font-size:15px;color:var(--jade-glow);font-weight:700;margin-bottom:14px;">${ending.subtitle}</div>
          <p style="font-size:14px;line-height:1.68;color:var(--text-light);">${ending.story}</p>
          <div class="ending-lesson">
            <strong style="color:var(--jade-glow);display:block;margin-bottom:4px;">🎓 Pelajaran Business Analyst:</strong>
            <span style="font-size:14px;line-height:1.55;">${ending.lesson}</span>
          </div>
        </div>
        <div>
          <canvas id="ending-scene-canvas" width="380" height="240" style="width:100%;border-radius:10px;border:2px solid var(--gold);"></canvas>
          <div style="margin-top:12px;background:var(--bg-card);border-radius:10px;padding:12px;font-size:13px;">
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Kas Akhir:</span><strong class="mono text-warn">${formatRp(state.kas)}</strong></div>
            ${
              totalDebt > 0
                ? `<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Utang Bank Aktif:</span><strong class="mono text-danger">-${formatRp(totalDebt)}</strong></div>
                   <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Kas Bersih (Evaluasi):</span><strong class="mono ${netKas >= ENDING_BALANCE.bankKasMin ? 'text-good' : 'text-danger'}">${formatRp(netKas)}</strong></div>`
                : ''
            }
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Skor Percaya:</span><strong class="mono text-good">${state.percaya}</strong></div>
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Skor Data:</span><strong class="mono" style="color:#7ec8f7;">${state.data}</strong></div>
            <div style="display:flex;justify-content:space-between;"><span>Duel Meja Bank:</span><strong class="${state.minigameResults.day7_duel ? 'text-good' : 'text-danger'}">${state.minigameResults.day7_duel ? 'MENANG' : 'KALAH'}</strong></div>
          </div>
        </div>
      </div>

      <div class="story-footer">
        <span style="font-size:13px;color:var(--text-muted);">Koleksi Ending Terbuka: <strong>${unlocked.length} / 11</strong></span>
        <div style="display:flex;gap:10px;">
          <button id="btn-end-sandbox" class="btn btn-gold">♾️ Lanjut Main di Mode Sandbox</button>
          <button id="btn-end-gallery" class="btn btn-secondary">🏆 Koleksi 11 Ending</button>
          <button id="btn-end-replay" class="btn btn-primary">🔄 Main Story Lagi</button>
        </div>
      </div>
    </div>
  `;

  const endCanvas = container.querySelector('#ending-scene-canvas');
  if (endCanvas) {
    endCanvas.width = 480;
    endCanvas.height = 300;
    const ectx = endCanvas.getContext('2d');
    const isGood = ending.category === 'True Ending' || ending.category === 'Good Ending' || ending.badgeClass === 'gold';
    const isBad = ending.category === 'Bad Ending' || ending.badgeClass === 'danger';
    const bgKey = isBad ? 'bg_street' : 'bg_dawn';
    const mood = isBad ? 'rain' : isGood ? 'dawn' : 'sunset';
    const cast = isBad ? ['awen', 'bryan'] : isGood ? ['kaksiti', 'pakhok', 'awen', 'ratna'] : ['pakhok', 'awen'];
    const startTs = performance.now();

    function animEnd(ts) {
      if (!container.classList.contains('active')) {
        endingRaf = 0;
        return;
      }
      const t = (ts - startTs) / 1000;
      const W = endCanvas.width;
      const H = endCanvas.height;
      ectx.clearRect(0, 0, W, H);
      ectx.imageSmoothingEnabled = false;

      const endingCgId = isBad ? 'cg_ending_bad' : 'cg_ending_good';
      if (getKeyCgImage(endingCgId)) {
        drawKeyCgFrame(ectx, W, H, endingCgId, {
          progress: (Math.sin(t * 0.25) + 1) * 0.5,
          zoomStart: 1.0,
          zoomEnd: 1.06,
          mood,
          t
        });
        drawCinemaVignette(ectx, W, H, 16);
        endingRaf = requestAnimationFrame(animEnd);
        return;
      }

      drawCinemaBackdrop(ectx, W, H, bgKey, {
        sceneId: isBad ? 'kopitiam_rain' : 'kopitiam_dawn',
        zoom: 1.08 + Math.sin(t * 0.25) * 0.04,
        panX: Math.sin(t * 0.18) * 26,
        mood,
        t
      });
      if (!isBad) {
        drawAnimeAtmosphereOverlay(ectx, W, H, 'hero_rise', W * 0.5, t);
        drawCinemaBokeh(ectx, W, H, t, 'rgba(255, 232, 148, 0.72)', 22);
      } else {
        drawAnimeAtmosphereOverlay(ectx, W, H, 'spotlight', W * 0.36, t);
      }

      if (cast.length === 4) {
        drawAnimatedStudioCutout(ectx, 'kaksiti', 86, H - 4, { height: 196, active: true, emotion: 'happy', t });
        drawAnimatedStudioCutout(ectx, 'pakhok', 192, H - 4, { height: 212, active: true, emotion: 'happy', manpu: 'heart', t });
        drawAnimatedStudioCutout(ectx, 'awen', 298, H - 4, { height: 220, active: true, emotion: 'determined', manpu: 'sparkle', t });
        drawAnimatedStudioCutout(ectx, 'ratna', 402, H - 4, { height: 200, active: true, emotion: 'happy', t });
        drawAnamorphicGlint(ectx, 302, 108, 0.5 + Math.abs(Math.sin(t * 2.2)) * 0.5, '#ffffff');
      } else if (isBad) {
        drawAnimatedStudioCutout(ectx, 'bryan', 350, H - 4, { height: 215, active: false, emotion: 'smug', t });
        drawAnimatedStudioCutout(ectx, 'awen', 165, H - 4, { height: 215, active: true, emotion: 'worried', manpu: 'gloom_lines', t });
      } else {
        drawAnimatedStudioCutout(ectx, 'pakhok', 160, H - 4, { height: 215, active: true, emotion: 'happy', manpu: 'sparkle', t });
        drawAnimatedStudioCutout(ectx, 'awen', 325, H - 4, { height: 220, active: true, emotion: 'determined', t });
      }

      drawForegroundParallax(ectx, W, H, isBad ? 'kopitiam_rain' : 'kopitiam_dawn', Math.sin(t * 0.18) * 26, t);
      drawCinemaVignette(ectx, W, H, 12);
      endingRaf = requestAnimationFrame(animEnd);
    }
    endingRaf = requestAnimationFrame(animEnd);
  }

  container.querySelector('#btn-end-sandbox').onclick = () => {
    sfx.click();
    callbacks.onStartSandbox();
  };
  container.querySelector('#btn-end-gallery').onclick = () => {
    sfx.click();
    callbacks.onOpenGallery();
  };
  container.querySelector('#btn-end-replay').onclick = () => {
    sfx.click();
    callbacks.onReplay();
  };
}

function rankClass(rank) {
  const r = String(rank || 'D').toUpperCase();
  if (r === 'S+') return 'r-sp';
  if (r === 'S') return 'r-s';
  if (r === 'A') return 'r-a';
  if (r === 'B') return 'r-b';
  if (r === 'C') return 'r-c';
  return 'r-d';
}

function renderScoreboardRowsHtml(scores, highlightId = null) {
  if (!scores || scores.length === 0) {
    return `
      <tr>
        <td colspan="9" style="text-align:center;padding:24px 12px;color:var(--text-muted);">
          Belum ada skor tercatat di database. Jadilah pemain pertama yang mencatatkan rekor Mode Endless!
        </td>
      </tr>
    `;
  }
  return scores
    .map((row, idx) => {
      const pos = row.position || idx + 1;
      const medal = pos === 1 ? '🥇' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : `#${pos}`;
      const isMe = highlightId !== null && String(row.id) === String(highlightId);
      const trCls = isMe ? 'sb-row-me' : pos === 1 ? 'sb-row-top1' : '';
      return `
        <tr class="${trCls}" data-score-id="${escapeHtml(row.id)}">
          <td class="mono" style="font-weight:800;white-space:nowrap;">${medal}</td>
          <td style="font-weight:700;color:${isMe ? '#8bf5cb' : pos === 1 ? '#ffe066' : '#fff'};">
            ${escapeHtml(row.playerName || 'Pemain')}
            ${isMe ? '<span class="pixel-badge" style="margin-left:6px;font-size:12px;padding:2px 6px;">BARU!</span>' : ''}
          </td>
          <td><span class="sb-rank-pill ${rankClass(row.rank)}">${escapeHtml(row.rank)}</span></td>
          <td class="mono" style="font-weight:800;color:${pos === 1 ? '#ffe066' : '#f8f5ec'};">${Number(row.score || 0).toLocaleString('id-ID')}</td>
          <td class="mono">${row.days || 1} Hr</td>
          <td class="mono">${row.served || 0}</td>
          <td class="mono">${row.mgWins || 0}</td>
          <td>${formatFailReasonBadge(row.reason)}</td>
          <td class="mono" style="font-size:12px;color:var(--text-muted);white-space:nowrap;">${escapeHtml(row.date || '-')}</td>
        </tr>
      `;
    })
    .join('');
}

export function renderEndlessGameOverScreen(container, state, failInfo, scoreData, callbacks) {
  const b = scoreData.breakdown;
  const savedLastName = getLastPlayerName();
  let submittedEntryId = null;

  container.innerHTML = `
    <div class="ending-shell" style="max-width:1040px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px;">
        <div>
          <span class="pixel-badge ${failInfo.reason === 'retired' ? 'gold' : 'danger'}">🔥 MODE ENDLESS BERAKHIR</span>
          <span id="endless-newbest-badge" class="pixel-badge gold hidden" style="margin-left:6px;">🏆 REKOR #1 BARU!</span>
          <h1 style="margin:8px 0 4px;font-size:25px;color:${failInfo.reason === 'retired' ? '#ffe066' : '#ff8585'};">${failInfo.headline}</h1>
          <p style="margin:0;color:var(--text-light);font-size:13.5px;">${failInfo.detail}</p>
        </div>
        <div style="text-align:center;background:rgba(255,209,102,0.12);border:2px solid ${scoreData.rankColor};border-radius:12px;padding:10px 20px;min-width:160px;">
          <div style="font-size:12px;color:var(--text-muted);letter-spacing:0.8px;">PERINGKAT AKHIR</div>
          <div style="font-size:36px;font-weight:900;color:${scoreData.rankColor};line-height:1.05;">${scoreData.rank}</div>
          <div style="font-size:12px;font-weight:700;color:#fff;">${scoreData.rankTitle}</div>
        </div>
      </div>

      <div style="background:linear-gradient(135deg, rgba(20,38,32,0.95), rgba(14,22,26,0.95));border:2px solid var(--gold);border-radius:12px;padding:15px 18px;text-align:center;margin-bottom:14px;">
        <div style="font-size:12px;color:var(--gold-bright);letter-spacing:1px;font-weight:700;">TOTAL AKUMULASI SKOR ENDLESS</div>
        <div class="mono" style="font-size:42px;font-weight:800;color:#ffe066;text-shadow:0 4px 18px rgba(255,209,102,0.35);margin:2px 0;">
          ${scoreData.total.toLocaleString('id-ID')}
        </div>
        <div style="font-size:13px;color:var(--text-muted);">
          Bertahan <strong>${scoreData.daysSurvived} Hari</strong> • <strong>${scoreData.totalServed} Pelanggan</strong> • <strong>${scoreData.mgWins}/${scoreData.mgPlayed} Krisis Menang</strong> • <strong>${scoreData.branches} Cabang</strong>
        </div>
      </div>

      <!-- PLAYER NAME INPUT FOR SQLITE DATABASE -->
      <div id="endless-name-entry-wrap" class="sb-entry-card">
        <div class="sb-entry-head">
          <h3>✍️ Masukkan Namamu untuk Dicatat di Papan Skor (Database)</h3>
          <span id="endless-db-status" class="sb-db-pill sqlite">🗄️ Menghubungkan Database...</span>
        </div>
        <form id="form-endless-score" autocomplete="off">
          <div class="sb-input-row">
            <input
              id="input-player-name"
              class="sb-name-input"
              type="text"
              maxlength="24"
              required
              placeholder="Ketik namamu di sini (cth: Awen, Budi, Rina)..."
              value="${escapeHtml(savedLastName)}"
            />
            <button id="btn-save-endless-score" type="submit" class="btn btn-gold btn-lg" style="white-space:nowrap;">
              💾 SIMPAN SKOR KE DATABASE
            </button>
          </div>
          <div id="sb-form-err" class="sb-form-err hidden"></div>
        </form>
      </div>

      <div class="report-grid" style="margin-bottom:16px;grid-template-columns:1fr 1.65fr;">
        <div class="panel-card">
          <h3>🧮 Rincian Akumulasi Skor</h3>
          <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
            <div style="display:flex;justify-content:space-between;"><span>📅 Hari Bertahan (${scoreData.daysSurvived} × 1.000)</span><strong class="mono text-good">+${b.daysPts.toLocaleString('id-ID')}</strong></div>
            <div style="display:flex;justify-content:space-between;"><span>☕ Pelanggan (${scoreData.totalServed} × 100)</span><strong class="mono text-good">+${b.servedPts.toLocaleString('id-ID')}</strong></div>
            <div style="display:flex;justify-content:space-between;"><span>💰 Laba Bersih (${formatRp(scoreData.netProfit)})</span><strong class="mono text-good">+${b.profitPts.toLocaleString('id-ID')}</strong></div>
            <div style="display:flex;justify-content:space-between;"><span>⚡ Krisis Menang (${scoreData.mgWins} × 750)</span><strong class="mono text-warn">+${b.minigamePts.toLocaleString('id-ID')}</strong></div>
            <div style="display:flex;justify-content:space-between;"><span>🏪 Cabang (${scoreData.branches} × 2.500)</span><strong class="mono text-warn">+${b.branchPts.toLocaleString('id-ID')}</strong></div>
            <div style="display:flex;justify-content:space-between;"><span>🤝 Bonus Reputasi & Data</span><strong class="mono" style="color:#7ec8f7;">+${b.repPts.toLocaleString('id-ID')}</strong></div>
          </div>
        </div>

        <div class="panel-card" style="border-color:var(--border-gold);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
            <h3 style="margin:0;">🏆 Papan Skor Semua Pemain</h3>
            <span id="endless-total-players" class="mono" style="font-size:12px;color:var(--text-muted);">Memuat data...</span>
          </div>
          <div class="sb-table-wrap" style="max-height:245px;">
            <table class="sb-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nama Pemain</th>
                  <th>Rank</th>
                  <th>Skor</th>
                  <th>Hari</th>
                  <th>Porsi</th>
                  <th>Krisis</th>
                  <th>Status</th>
                  <th>Tanggal</th>
                </tr>
              </thead>
              <tbody id="endless-sb-tbody">
                <tr><td colspan="9" style="text-align:center;padding:18px;color:var(--text-muted);">⏳ Mengambil data dari database...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="story-footer">
        <span style="font-size:13px;color:var(--text-muted);">Kas Terakhir: <strong class="mono ${state.kas < 0 ? 'text-danger' : 'text-good'}">${formatRp(state.kas)}</strong> • Percaya: <strong>${state.percaya}</strong></span>
        <div style="display:flex;gap:10px;">
          <button id="btn-endless-retry" class="btn btn-gold btn-lg">🔥 Main Endless Lagi →</button>
          <button id="btn-endless-home" class="btn btn-secondary">🏠 Menu Utama</button>
        </div>
      </div>
    </div>
  `;

  const tbody = container.querySelector('#endless-sb-tbody');
  const dbStatusEl = container.querySelector('#endless-db-status');
  const totalEl = container.querySelector('#endless-total-players');
  const nameInput = container.querySelector('#input-player-name');
  const formEl = container.querySelector('#form-endless-score');
  const errEl = container.querySelector('#sb-form-err');
  const saveBtn = container.querySelector('#btn-save-endless-score');
  const entryWrap = container.querySelector('#endless-name-entry-wrap');
  const newBestBadge = container.querySelector('#endless-newbest-badge');

  function updateBoardView(res, highlightId = null) {
    if (!res) return;
    if (dbStatusEl) {
      const isDb = res.source === 'sqlite';
      dbStatusEl.className = `sb-db-pill ${isDb ? 'sqlite' : 'local'}`;
      dbStatusEl.textContent = isDb
        ? `🗄️ SQLite Database Terhubung`
        : `💾 Penyimpanan Lokal (Jalankan server.py untuk SQLite)`;
    }
    if (totalEl) {
      totalEl.textContent = `${res.totalCount || 0} skor tercatat`;
    }
    if (tbody) {
      tbody.innerHTML = renderScoreboardRowsHtml(res.scores || [], highlightId);
      if (highlightId !== null) {
        const myRow = tbody.querySelector(`tr[data-score-id="${highlightId}"]`);
        if (myRow) myRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }

  // Load current database scores immediately
  fetchScoreboard(100).then((res) => updateBoardView(res, submittedEntryId));
  if (nameInput) setTimeout(() => nameInput.focus(), 60);

  if (formEl) {
    formEl.onsubmit = async (ev) => {
      ev.preventDefault();
      if (submittedEntryId !== null) return;
      const playerName = (nameInput?.value || '').trim();
      if (!playerName) {
        errEl.textContent = '⚠️ Mohon masukkan namamu dulu sebelum menyimpan skor!';
        errEl.classList.remove('hidden');
        nameInput?.focus();
        return;
      }
      errEl.classList.add('hidden');
      saveBtn.disabled = true;
      saveBtn.textContent = '⏳ Menyimpan...';

      const res = await submitEndlessScore({
        playerName,
        scoreData,
        failReason: failInfo.reason
      });

      if (!res.ok) {
        errEl.textContent = `⚠️ ${res.error || 'Gagal menyimpan skor.'}`;
        errEl.classList.remove('hidden');
        saveBtn.disabled = false;
        saveBtn.textContent = '💾 SIMPAN SKOR KE DATABASE';
        return;
      }

      submittedEntryId = res.entry?.id ?? 'saved';
      sfx.win();
      if (res.isNewBest && newBestBadge) {
        newBestBadge.classList.remove('hidden');
      }

      const sourceLabel = res.source === 'sqlite' ? 'Database SQLite' : 'Penyimpanan Lokal';
      entryWrap.innerHTML = `
        <div class="sb-saved-banner">
          <div>
            <div style="font-size:15px;font-weight:800;color:#8bf5cb;">
              ✅ Skor Tersimpan atas nama "${escapeHtml(res.entry.playerName)}"!
            </div>
            <div style="font-size:13px;color:var(--text-light);margin-top:2px;">
              Peringkat Global: <strong class="mono" style="color:#ffe066;">#${res.position}</strong> dari <strong>${res.totalCount}</strong> skor tercatat di <strong>${sourceLabel}</strong>.
            </div>
          </div>
          <span class="sb-db-pill ${res.source === 'sqlite' ? 'sqlite' : 'local'}">
            ${res.source === 'sqlite' ? '🗄️ Tersimpan di SQLite DB' : '💾 Tersimpan Lokal'}
          </span>
        </div>
      `;
      updateBoardView(res, submittedEntryId);
    };
  }

  const confirmLeaveIfUnsaved = () => {
    if (submittedEntryId !== null) return true;
    return window.confirm('Skormu belum disimpan ke Papan Skor! Yakin ingin keluar tanpa mencatat namamu?');
  };

  container.querySelector('#btn-endless-retry').onclick = () => {
    if (!confirmLeaveIfUnsaved()) return;
    sfx.click();
    callbacks.onStartSandbox();
  };
  container.querySelector('#btn-endless-home').onclick = () => {
    if (!confirmLeaveIfUnsaved()) return;
    sfx.click();
    callbacks.onHome();
  };
}

export function renderScoreboardModal(root) {
  root.innerHTML = `
    <div id="sb-modal-stats" class="sb-stats-strip">
      <div class="sb-stat-box"><small>Total Pemain Tercatat</small><strong class="mono" id="sb-st-count">-</strong></div>
      <div class="sb-stat-box"><small>Juara #1 Saat Ini</small><strong id="sb-st-champ">-</strong></div>
      <div class="sb-stat-box"><small>Status Penyimpanan</small><div id="sb-st-source" style="margin-top:4px;"><span class="sb-db-pill sqlite">⏳ Memuat...</span></div></div>
    </div>

    <div class="sb-search-bar">
      <input id="sb-modal-search" class="sb-search-input" type="text" placeholder="🔍 Cari nama pemain di database..." />
      <button id="sb-modal-refresh" class="btn btn-secondary">🔄 Muat Ulang</button>
    </div>

    <div class="sb-table-wrap" style="max-height:420px;">
      <table class="sb-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Nama Pemain</th>
            <th>Rank</th>
            <th>Skor</th>
            <th>Hari</th>
            <th>Pelanggan</th>
            <th>Krisis</th>
            <th>Akhir</th>
            <th>Tanggal</th>
          </tr>
        </thead>
        <tbody id="sb-modal-tbody">
          <tr><td colspan="9" style="text-align:center;padding:24px;color:var(--text-muted);">⏳ Mengambil data dari SQLite Database...</td></tr>
        </tbody>
      </table>
    </div>
  `;

  const tbody = root.querySelector('#sb-modal-tbody');
  const countEl = root.querySelector('#sb-st-count');
  const champEl = root.querySelector('#sb-st-champ');
  const srcEl = root.querySelector('#sb-st-source');
  const searchEl = root.querySelector('#sb-modal-search');
  const refreshBtn = root.querySelector('#sb-modal-refresh');

  async function load(q = '') {
    const res = await fetchScoreboard(200, q);
    countEl.textContent = `${res.totalCount || 0} Skor`;
    if (!q && res.scores && res.scores.length > 0) {
      const top = res.scores[0];
      champEl.textContent = `${top.playerName} (${Number(top.score).toLocaleString('id-ID')})`;
    } else if (!q) {
      champEl.textContent = 'Belum ada';
    }
    const isDb = res.source === 'sqlite';
    srcEl.innerHTML = `<span class="sb-db-pill ${isDb ? 'sqlite' : 'local'}">${isDb ? '🗄️ SQLite Database (data/kohpitiam_scores.db)' : '💾 Penyimpanan Lokal'}</span>`;
    tbody.innerHTML = renderScoreboardRowsHtml(res.scores || [], null);
  }

  let debounceTimer = 0;
  searchEl.oninput = () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => load(searchEl.value), 180);
  };
  refreshBtn.onclick = () => {
    sfx.click();
    load(searchEl.value);
  };

  load('');
}

export function renderGalleryModal(root) {
  let activeTab = 'achievements';

  function draw() {
    const unlocked = getUnlockedEndings();
    const unlockedAch = getUnlockedAchievements();
    const achPct = Math.round((unlockedAch.length / ACHIEVEMENTS.length) * 100);

    root.innerHTML = `
      <div class="ba-tablet-tabs" style="margin-bottom:14px;">
        <button class="ba-tab-btn ${activeTab === 'achievements' ? 'active' : ''}" data-gtab="achievements">🏅 Pencapaian Steam (${unlockedAch.length} / ${ACHIEVEMENTS.length})</button>
        <button class="ba-tab-btn ${activeTab === 'endings' ? 'active' : ''}" data-gtab="endings">🏆 Koleksi 11 Ending (${unlocked.length} / 11)</button>
      </div>
      <div id="gallery-tab-body"></div>
    `;

    const body = root.querySelector('#gallery-tab-body');
    if (activeTab === 'achievements') {
      body.innerHTML = `
        <div class="ach-progress-banner">
          <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:6px;">
            <span>Progres Koleksi Trofi Kedai Hok Seng</span>
            <span class="mono text-good">${unlockedAch.length} / ${ACHIEVEMENTS.length} (${achPct}%)</span>
          </div>
          <div class="bep-gauge-track"><div class="bep-gauge-fill" style="width:${achPct}%"></div></div>
        </div>
        <div class="ach-trophy-grid">
          ${ACHIEVEMENTS.map((a) => {
            const done = unlockedAch.includes(a.id);
            return `
              <div class="ach-trophy-card ${done ? 'unlocked' : 'locked'}">
                <div class="ach-trophy-icon">${done ? a.icon : '🔒'}</div>
                <div class="ach-trophy-info">
                  <strong>${a.title}</strong>
                  <p>${a.desc}</p>
                </div>
                <span class="pixel-badge ${done ? 'gold' : ''}" style="font-size:12px;">${done ? 'TERBUKA' : 'TERKUNCI'}</span>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else {
      body.innerHTML = `
        <p style="font-size:13px;color:var(--text-muted);margin-bottom:14px;">
          Terdapat <strong>11 Ending</strong> di Story Mode berdasarkan kombinasi <strong>Kas</strong>, <strong>Percaya</strong>, <strong>Data</strong>, keputusan bisnis, dan hasil <strong>Duel Final Hari 7</strong>.
        </p>
        <div class="gallery-grid">
          ${Object.values(ENDINGS)
            .map((e) => {
              const isOpen = unlocked.includes(e.id);
              return `
                <div class="gallery-card ${isOpen ? 'unlocked' : 'locked'}">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                    <span class="pixel-badge ${e.badgeClass}">#${e.id} ${e.category}</span>
                    <span style="font-size:12px;">${isOpen ? '🔓 Terbuka' : '🔒 Terkunci'}</span>
                  </div>
                  <strong style="display:block;font-size:15px;color:var(--gold-bright);margin-bottom:4px;">${e.name}</strong>
                  <div style="font-size:12px;color:var(--jade-glow);margin-bottom:6px;">${e.conditionText}</div>
                  <p style="font-size:12px;color:var(--text-muted);line-height:1.45;">
                    ${isOpen ? e.lesson : 'Mainkan Story Mode dan temukan kombinasi strategi bisnis untuk membuka ending ini.'}
                  </p>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }

    root.querySelectorAll('.ba-tab-btn').forEach((b) => {
      b.onclick = () => {
        activeTab = b.dataset.gtab;
        sfx.click();
        draw();
      };
    });
  }

  draw();
}
