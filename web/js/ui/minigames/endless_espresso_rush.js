// ENDLESS HARDCORE MINIGAME 1: LEDAKAN MESIN ESPRESSO (Tekanan Uap Presisi!)

import { MINIGAME_BALANCE } from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';

export function runEndlessEspressoRush(root, state, finish) {
  const cfg = MINIGAME_BALANCE.endless_espresso_rush;
  const week = Math.max(1, Math.floor(((state?.day || 1) - 1) / 7) + 1);
  const targetHits = Math.min(cfg.maxTargetHits, cfg.baseTargetHits + Math.floor(week / cfg.weekPerExtraHit));
  let hits = 0;
  let misses = 0;
  let timeLeft = Math.max(cfg.minDurationSec, cfg.baseDurationSec - week);
  let ended = false;

  let needle = 0.1;
  let dir = 1;
  let speed = cfg.baseNeedleSpeed + week * cfg.weekNeedleSpeedAdd;
  let zoneCenter = 0.5;
  let zoneWidth = Math.max(cfg.minInitialZoneWidth, cfg.baseZoneWidth - week * cfg.weekZoneShrink);
  let rafId = 0;
  let lastTs = 0;

  root.innerHTML = `
    <div class="mg-header">
      <div>
        <span class="pixel-badge danger">🔥 KRISIS ENDLESS • MESIN KOPI</span>
        <h2 style="margin-top:6px;">Stabilkan Tekanan Ketel Espresso!</h2>
      </div>
      <div class="mg-hud-right">
        <span id="mge1-score" class="pixel-badge gold">STABIL: 0 / ${targetHits}</span>
        <div id="mge1-timer" class="mg-timer">${timeLeft}s</div>
      </div>
    </div>
    <p style="font-size:13px;color:var(--text-muted);margin-bottom:10px;">
      Tekan tombol <strong>KATUP UAP</strong> (atau tekan <strong>SPASI</strong>) tepat saat jarum berada di <strong>zona hijau</strong>! Salah tekan mengurangi waktu -${cfg.missTimePenaltySec} detik!
    </p>
    <canvas id="mge1-canvas" class="mg-canvas" width="760" height="220"></canvas>
    <div style="display:flex;justify-content:center;gap:12px;margin-top:12px;align-items:center;">
      <button id="mge1-valve" class="btn btn-primary btn-lg">💨 BUKA KATUP UAP (SPASI / KLIK)</button>
      <span id="mge1-msg" class="mono" style="font-size:12.5px;color:var(--gold-bright);">Siap... tunggu jarum di zona hijau!</span>
    </div>
  `;

  const canvas = root.querySelector('#mge1-canvas');
  const ctx = canvas.getContext('2d');
  const scoreEl = root.querySelector('#mge1-score');
  const timerEl = root.querySelector('#mge1-timer');
  const msgEl = root.querySelector('#mge1-msg');

  function triggerValve() {
    if (ended) return;
    const dist = Math.abs(needle - zoneCenter);
    if (dist <= zoneWidth / 2) {
      hits++;
      sfx.stamp();
      speed += cfg.hitNeedleSpeedAdd;
      zoneCenter = 0.2 + Math.random() * 0.6;
      zoneWidth = Math.max(cfg.minHitZoneWidth, zoneWidth * cfg.hitZoneShrinkMult);
      scoreEl.textContent = `STABIL: ${hits} / ${targetHits}`;
      msgEl.innerHTML = `<strong class="text-good">✅ PAS! Tekanan turun! (${hits}/${targetHits})</strong>`;
      if (hits >= targetHits) endGame(true);
    } else {
      misses++;
      timeLeft = Math.max(cfg.minTimeAfterPenaltySec, timeLeft - cfg.missTimePenaltySec);
      timerEl.textContent = `${timeLeft}s`;
      sfx.error();
      msgEl.innerHTML = `<strong class="text-danger">💥 MELESET! Uap panas menyembur (-${cfg.missTimePenaltySec} detik)!</strong>`;
      if (misses >= cfg.maxMisses) endGame(false);
    }
  }

  const onKey = (e) => {
    if (e.key === ' ') {
      e.preventDefault();
      triggerValve();
    }
  };
  window.addEventListener('keydown', onKey);
  root.querySelector('#mge1-valve').onclick = triggerValve;

  const timerInt = setInterval(() => {
    if (ended) return;
    timeLeft--;
    timerEl.textContent = `${timeLeft}s`;
    if (timeLeft <= cfg.urgentSec) timerEl.classList.add('urgent');
    if (timeLeft <= 0) endGame(false);
  }, 1000);

  function loop(ts) {
    if (ended) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.max(0.001, Math.min(0.05, (ts - lastTs) / 1000));
    lastTs = ts;
    needle += dir * speed * dt;
    if (needle >= 1) { needle = 1; dir = -1; }
    if (needle <= 0) { needle = 0; dir = 1; }

    ctx.clearRect(0, 0, 760, 220);
    ctx.fillStyle = '#12191d';
    ctx.fillRect(0, 0, 760, 220);

    // Pressure bar track
    const bx = 55, by = 84, bw = 650, bh = 54;
    const dangerG = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    dangerG.addColorStop(0, '#7f1d1d');
    dangerG.addColorStop(0.5, '#b45309');
    dangerG.addColorStop(1, '#991b1b');
    ctx.fillStyle = dangerG;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();

    // Sweet spot emerald zone
    const zx = bx + (zoneCenter - zoneWidth / 2) * bw;
    const zw = zoneWidth * bw;
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.roundRect(zx, by + 3, zw, bh - 6, 8); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();

    // Moving razor white-gold needle
    const nx = bx + needle * bw;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 14;
    ctx.fillRect(nx - 4, by - 14, 8, bh + 28);
    ctx.shadowBlur = 0;

    // Header steam pressure readout
    ctx.fillStyle = '#f8f5ec';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`TEKANAN KETEL: ${Math.round(60 + needle * 90)} PSI  •  KESALAHAN: ${misses} / ${cfg.maxMisses}`, 380, 44);
    ctx.fillStyle = '#9eb3a8';
    ctx.font = '12px "Space Grotesk", sans-serif';
    ctx.fillText('ZONA AMAN HIJAU', zx + zw / 2, by + bh + 26);

    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);

  function endGame(won) {
    if (ended) return;
    ended = true;
    clearInterval(timerInt);
    cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
    finish(won, { headline: won ? '💨 Ketel Uap Stabil & Siap Seduh Kilat!' : '💥 Ketel Overheat & Harus Diservis!' });
  }
}
