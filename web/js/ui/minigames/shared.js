// KOHPITIAM — Shared Minigame FX Helpers & Post-Minigame Result Screen

import {
  CLOSING_BALANCE,
  ENDLESS_SCORE_BALANCE,
  MINIGAME_BALANCE,
  MINIGAME_CONSEQUENCES
} from '../../config/balanceConfig.js';
import { sfx } from '../../engine/audio.js';
import { formatRp, getBondEffects } from '../../engine/state.js';
import { renderMinigamePixelIcon } from '../../render/minigameVisualKit.js';
import { mountPostMinigameCutscene, mountPostMinigameCutsceneStage } from '../minigameCutscenes.js';

export function drawComicStarburst(ctx, x, y, outerR, innerR, spikes, fill, stroke) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = (i * Math.PI) / spikes;
    const px = x + Math.cos(ang) * r;
    const py = y + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export function drawOrbitingStars(ctx, cx, cy, rx, ry, t, count = 3) {
  for (let i = 0; i < count; i++) {
    const ang = t * 7.5 + (i * Math.PI * 2) / count;
    const sx = cx + Math.cos(ang) * rx;
    const sy = cy + Math.sin(ang) * ry;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(t * 6 + i);
    drawComicStarburst(ctx, 0, 0, 8, 3.5, 5, '#ffe066', '#9a5b08');
    ctx.restore();
  }
}

export function shuffleCards(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ============================================================
// SINGLE SOURCE OF TRUTH RULE SUMMARY & DIEGETIC PIXEL HUD
// ============================================================

export function getMinigameRuleSummary(id) {
  const cfg = MINIGAME_BALANCE[id];
  if (!cfg) return null;
  const durationSec = cfg.durationSec ?? cfg.baseDurationSec ?? cfg.durationPerQuestionSec ?? 25;
  const penaltySec =
    cfg.wrongClickTimePenaltySec ??
    cfg.wrongMatchTimePenaltySec ??
    cfg.missTimePenaltySec ??
    cfg.wrongStepTimePenaltySec ??
    0;
  const target =
    cfg.targetHits ??
    cfg.targetBadItems ??
    cfg.targetSpots ??
    cfg.targetOrders ??
    cfg.targetPower ??
    cfg.minCorrectToWin ??
    cfg.claimCount ??
    cfg.knotCount ??
    cfg.initialHp ??
    cfg.baseTargetHits ??
    0;
  return {
    id,
    durationSec,
    penaltySec,
    urgentSec: cfg.urgentSec ?? 6,
    target,
    raw: cfg
  };
}

export function renderMinigameTimerBar(id, accent = 'gold') {
  return `
    <div class="mg-timer-bar-wrap mg-diegetic-bar" id="${id}-wrap" aria-hidden="true">
      <div class="mg-timer-bar-track">
        <div class="mg-timer-bar-fill ${accent}" id="${id}" style="width:100%;"></div>
        <div class="mg-timer-bar-notches"></div>
      </div>
    </div>
  `;
}

export function updateMinigameTimerBar(root, id, timeLeft, maxDuration, urgentSec = 8) {
  if (!root || typeof root.querySelector !== 'function') return;
  const fill = root.querySelector(`#${id}`);
  const wrap = root.querySelector(`#${id}-wrap`);
  const pct = Math.max(0, Math.min(100, (timeLeft / Math.max(1, maxDuration)) * 100));
  const isUrgent = timeLeft <= urgentSec;
  if (fill) {
    if (fill.style) fill.style.width = `${pct.toFixed(1)}%`;
    fill.classList?.toggle?.('urgent', isUrgent);
  }
  if (wrap) {
    wrap.classList?.toggle?.('urgent', isUrgent);
  }
  const stage = root.querySelector('.mg-stage-shell');
  if (stage) {
    stage.classList?.toggle?.('mg-urgent-stage', isUrgent);
  }
  if (isUrgent && timeLeft > 0) {
    const urgency = 1 - Math.max(0, timeLeft) / Math.max(1, urgentSec);
    if (typeof sfx.mgHeartbeat === 'function') sfx.mgHeartbeat(urgency);
  }
}

export function renderMinigameComboMeter(id = 'mg-combo') {
  return `
    <div class="mg-combo-meter hidden" id="${id}" aria-live="polite">
      ${renderMinigamePixelIcon('fire', '', 15)}
      <span class="mg-combo-label">COMBO</span>
      <strong class="mg-combo-val mono" id="${id}-val">x0</strong>
    </div>
  `;
}

export function updateMinigameComboMeter(root, id = 'mg-combo', combo = 0) {
  if (!root || typeof root.querySelector !== 'function') return;
  const box = root.querySelector(`#${id}`);
  const valEl = root.querySelector(`#${id}-val`);
  const streak = Math.max(0, Math.floor(Number(combo) || 0));
  if (!box) return;
  if (streak < 2) {
    box.classList?.add?.('hidden');
    box.classList?.remove?.('hot', 'fever', 'pop');
    return;
  }
  box.classList?.remove?.('hidden', 'hot', 'fever', 'pop');
  if (valEl) valEl.textContent = `x${streak}`;
  if (streak >= 5) box.classList?.add?.('fever');
  else if (streak >= 3) box.classList?.add?.('hot');
  void box.offsetWidth;
  box.classList?.add?.('pop');
}

export function triggerStageShake(el, intensity = 'soft') {
  if (!el || !el.classList) return;
  const cls = intensity === 'hard' ? 'mg-shake-hard' : 'mg-shake-soft';
  el.classList.remove('mg-shake-soft', 'mg-shake-hard');
  void el.offsetWidth;
  el.classList.add(cls);
}

export function triggerHitFlash(el, kind = 'good') {
  if (!el || !el.classList) return;
  const cls = kind === 'bad' ? 'mg-flash-bad' : 'mg-flash-good';
  el.classList.remove('mg-flash-good', 'mg-flash-bad');
  void el.offsetWidth;
  el.classList.add(cls);
}

export function spawnMinigameFloatPop(hostEl, text, kind = 'good') {
  if (!hostEl || typeof hostEl.appendChild !== 'function' || typeof document === 'undefined') return;
  const pop = document.createElement('div');
  if (!pop) return;
  pop.className = `mg-float-pop ${kind}`;
  pop.textContent = text;
  hostEl.appendChild(pop);
  setTimeout(() => {
    if (typeof pop.remove === 'function') pop.remove();
    else if (pop.parentNode && typeof pop.parentNode.removeChild === 'function') {
      pop.parentNode.removeChild(pop);
    }
  }, 680);
}

export function showMinigameOutcomeBanner(hostEl, won, title, subtitle = '') {
  if (!hostEl || typeof hostEl.appendChild !== 'function' || typeof document === 'undefined') return;
  const existing = typeof hostEl.querySelector === 'function' ? hostEl.querySelector('.mg-outcome-overlay') : null;
  if (existing && typeof existing.remove === 'function') existing.remove();
  const ov = document.createElement('div');
  if (!ov) return;
  ov.className = `mg-outcome-overlay ${won ? 'win' : 'lose'}`;
  ov.innerHTML = `
    <div class="mg-outcome-card ${won ? 'win' : 'lose'}">
      <div class="mg-outcome-stamp">${won ? 'BERHASIL!' : 'GAGAL!'}</div>
      <div class="mg-outcome-title">${title}</div>
      ${subtitle ? `<div class="mg-outcome-sub">${subtitle}</div>` : ''}
    </div>
  `;
  hostEl.appendChild(ov);
}

const SVG_ICON_DEFS = {
  shophouse: `<g>
    <rect x="7" y="20" width="34" height="22" rx="2.5" fill="#d9c4a1" stroke="#2d1a0f" stroke-width="2.2"/>
    <path d="M4 21 L24 7 L44 21 Z" fill="#b4432c" stroke="#2d1a0f" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="11" y="25" width="8" height="8" rx="1.2" fill="#2b8a6b" stroke="#2d1a0f" stroke-width="1.6"/>
    <rect x="29" y="25" width="8" height="8" rx="1.2" fill="#2b8a6b" stroke="#2d1a0f" stroke-width="1.6"/>
    <rect x="20" y="28" width="8" height="14" rx="1" fill="#6b3e22" stroke="#2d1a0f" stroke-width="1.6"/>
    <rect x="14" y="15" width="20" height="4.5" rx="1.5" fill="#ffd166" stroke="#2d1a0f" stroke-width="1.2"/>
  </g>`,
  traffic_jam: `<g>
    <rect x="5" y="24" width="38" height="14" rx="4" fill="#c93b3b" stroke="#230b0b" stroke-width="2.2"/>
    <path d="M12 24 L16 15 L32 15 L36 24 Z" fill="#e85d5d" stroke="#230b0b" stroke-width="2"/>
    <rect x="17" y="17.5" width="14" height="5" rx="1.2" fill="#bae6fd" stroke="#230b0b" stroke-width="1.3"/>
    <circle cx="13" cy="38" r="4.2" fill="#18181b" stroke="#d4d4d8" stroke-width="1.5"/>
    <circle cx="35" cy="38" r="4.2" fill="#18181b" stroke="#d4d4d8" stroke-width="1.5"/>
    <rect x="7" y="27" width="4.5" height="4" rx="1" fill="#ffe066"/>
    <rect x="36.5" y="27" width="4.5" height="4" rx="1" fill="#ffe066"/>
    <path d="M6 10 L42 10" stroke="#ffd166" stroke-width="4.5" stroke-dasharray="6 4" stroke-linecap="round"/>
    <path d="M6 10 L42 10" stroke="#230b0b" stroke-width="1.4" stroke-dasharray="2 8"/>
  </g>`,
  pickup_truck: `<g>
    <rect x="5" y="20" width="23" height="14" rx="2.5" fill="#2ca57d" stroke="#102920" stroke-width="2"/>
    <path d="M28 16 L37 16 L43 24 L43 34 L28 34 Z" fill="#ffd166" stroke="#102920" stroke-width="2" stroke-linejoin="round"/>
    <rect x="30.5" y="18.5" width="7.5" height="6" rx="1" fill="#bae6fd" stroke="#102920" stroke-width="1.4"/>
    <rect x="8" y="14" width="17" height="6" rx="1.5" fill="#d4a373" stroke="#102920" stroke-width="1.5"/>
    <circle cx="14" cy="35" r="4.4" fill="#18181b" stroke="#e2e8f0" stroke-width="1.5"/>
    <circle cx="35" cy="35" r="4.4" fill="#18181b" stroke="#e2e8f0" stroke-width="1.5"/>
  </g>`,
  kopitiam_goal: `<g>
    <rect x="8" y="20" width="32" height="21" rx="3" fill="#f5ead4" stroke="#2d1a0f" stroke-width="2.2"/>
    <path d="M5 21 L9 11 L39 11 L43 21 Z" fill="#1e6b52" stroke="#2d1a0f" stroke-width="2"/>
    <path d="M13 11 L11 21 M21 11 L20 21 M27 11 L28 21 M35 11 L37 21" stroke="#ffd166" stroke-width="2.2"/>
    <path d="M17 26 H29 V33 C29 36 26 37 23 37 C20 37 17 36 17 33 Z" fill="#6b3e22" stroke="#2d1a0f" stroke-width="1.7"/>
    <path d="M29 27.5 H32 C33.5 27.5 34 32 32 32 H29" fill="none" stroke="#2d1a0f" stroke-width="1.7"/>
  </g>`,
  wax_seal_valid: `<g>
    <circle cx="24" cy="22" r="15" fill="#1e6b52" stroke="#0d3b2c" stroke-width="2.4"/>
    <circle cx="24" cy="22" r="10.5" fill="none" stroke="#ffd166" stroke-width="1.8" stroke-dasharray="3 2"/>
    <path d="M18 22.5 L22.2 26.8 L31 17.5" fill="none" stroke="#ffd166" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M18 35 L15 44 L21 41 L24 44 L24 35" fill="#15523d" stroke="#0d3b2c" stroke-width="1.4"/>
    <path d="M30 35 L33 44 L27 41 L24 44 L24 35" fill="#1e6b52" stroke="#0d3b2c" stroke-width="1.4"/>
  </g>`,
  wax_seal_fake: `<g>
    <circle cx="24" cy="22" r="15" fill="#b91c1c" stroke="#450a0a" stroke-width="2.4"/>
    <circle cx="24" cy="22" r="10.5" fill="none" stroke="#fca5a5" stroke-width="1.8" stroke-dasharray="4 3"/>
    <path d="M18.5 16.5 L29.5 27.5 M29.5 16.5 L18.5 27.5" stroke="#fef2f2" stroke-width="3" stroke-linecap="round"/>
    <path d="M18 35 L15 44 L21 41 L24 44 L24 35" fill="#7f1d1d" stroke="#450a0a" stroke-width="1.4"/>
    <path d="M30 35 L33 44 L27 41 L24 44 L24 35" fill="#991b1b" stroke="#450a0a" stroke-width="1.4"/>
  </g>`,
  magnifier: `<g>
    <circle cx="21" cy="20" r="12" fill="rgba(186,230,253,0.28)" stroke="#ffd166" stroke-width="3.2"/>
    <path d="M15 15 A7 7 0 0 1 25 14" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
    <line x1="30" y1="29" x2="42" y2="41" stroke="#b45309" stroke-width="6" stroke-linecap="round"/>
    <line x1="30" y1="29" x2="42" y2="41" stroke="#ffd166" stroke-width="2.5" stroke-linecap="round"/>
  </g>`,
  cockroach: `<g>
    <ellipse cx="24" cy="26" rx="9" ry="13" fill="#5c2d16" stroke="#1f0e06" stroke-width="2.2"/>
    <ellipse cx="24" cy="14" rx="5.5" ry="4.5" fill="#3f1d0d" stroke="#1f0e06" stroke-width="1.8"/>
    <path d="M21 11 Q13 3 8 6 M27 11 Q35 3 40 6" fill="none" stroke="#3f1d0d" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M15 20 L6 16 M15 26 L5 26 M16 32 L7 38 M33 20 L42 16 M33 26 L43 26 M32 32 L41 38" stroke="#2d1409" stroke-width="2" stroke-linecap="round"/>
    <path d="M24 18 V37" stroke="#854524" stroke-width="1.4"/>
  </g>`,
  spoiled_milk: `<g>
    <path d="M14 14 L24 7 L34 14 V39 C34 41 32 42 30 42 H18 C16 42 14 41 14 39 Z" fill="#d9e4c7" stroke="#263319" stroke-width="2.2"/>
    <rect x="14" y="21" width="20" height="12" fill="#84a955" stroke="#263319" stroke-width="1.5"/>
    <circle cx="21" cy="27" r="2.2" fill="#263319"/>
    <circle cx="27" cy="27" r="2.2" fill="#263319"/>
    <path d="M19 10 Q16 5 19 3 M29 10 Q32 5 29 3" fill="none" stroke="#84cc16" stroke-width="2" stroke-linecap="round"/>
  </g>`,
  moldy_sponge: `<g>
    <rect x="7" y="15" width="34" height="20" rx="5" fill="#d9b44a" stroke="#3b270b" stroke-width="2.2"/>
    <rect x="7" y="29" width="34" height="7" rx="3" fill="#4d7c0f" stroke="#263b08" stroke-width="1.8"/>
    <circle cx="16" cy="22" r="3.4" fill="#3f6212"/>
    <circle cx="29" cy="20" r="2.8" fill="#65a30d"/>
    <circle cx="23" cy="25" r="2.3" fill="#365314"/>
    <circle cx="34" cy="24" r="2" fill="#4d7c0f"/>
  </g>`,
  moldy_bread: `<g>
    <path d="M10 20 C8 12 15 8 24 8 C33 8 40 12 38 20 V38 C38 40 36 41 34 41 H14 C12 41 10 40 10 38 Z" fill="#d6a562" stroke="#3b2310" stroke-width="2.2"/>
    <path d="M14 20 C13 15 18 12 24 12 C30 12 35 15 34 20 V37 H14 Z" fill="#efe2c4"/>
    <circle cx="20" cy="22" r="3.5" fill="#4d7c0f"/>
    <circle cx="28" cy="28" r="4.2" fill="#365314"/>
    <circle cx="21" cy="31" r="2.2" fill="#65a30d"/>
  </g>`,
  unlabeled_syrup: `<g>
    <rect x="19" y="6" width="10" height="7" rx="1.5" fill="#a855f7" stroke="#240b36" stroke-width="1.8"/>
    <path d="M19 13 L13 21 V39 C13 41 15 42 17 42 H31 C33 42 35 41 35 39 V21 L29 13 Z" fill="#c084fc" stroke="#240b36" stroke-width="2.2"/>
    <rect x="16" y="23" width="16" height="12" rx="2" fill="#fef3c7" stroke="#240b36" stroke-width="1.5" stroke-dasharray="3 2"/>
    <text x="24" y="33" text-anchor="middle" font-size="11" font-weight="900" fill="#991b1b">?</text>
  </g>`,
  open_trash: `<g>
    <path d="M11 17 H37 L34 41 H14 Z" fill="#64748b" stroke="#0f172a" stroke-width="2.2"/>
    <path d="M9 14 L39 10" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>
    <line x1="19" y1="22" x2="20" y2="36" stroke="#334155" stroke-width="2"/>
    <line x1="24" y1="22" x2="24" y2="36" stroke="#334155" stroke-width="2"/>
    <line x1="29" y1="22" x2="28" y2="36" stroke="#334155" stroke-width="2"/>
    <circle cx="16" cy="9" r="2" fill="#84cc16"/>
    <circle cx="26" cy="7" r="2.3" fill="#a3e635"/>
    <circle cx="34" cy="14" r="1.8" fill="#84cc16"/>
  </g>`,
  rusty_pan: `<g>
    <circle cx="20" cy="26" r="13" fill="#475569" stroke="#1e293b" stroke-width="2.2"/>
    <circle cx="20" cy="26" r="9.5" fill="#7c2d12"/>
    <circle cx="17" cy="23" r="3.5" fill="#b45309"/>
    <circle cx="24" cy="29" r="3" fill="#9a3412"/>
    <line x1="31" y1="20" x2="43" y2="12" stroke="#1e293b" stroke-width="5.5" stroke-linecap="round"/>
    <line x1="31" y1="20" x2="43" y2="12" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>
  </g>`,
  hand_soap: `<g>
    <path d="M21 10 H31 V13 H26 V16 H22 V13 H21 Z" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.6"/>
    <rect x="14" y="16" width="20" height="25" rx="5" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2.2"/>
    <rect x="17" y="23" width="14" height="10" rx="2" fill="#f0f9ff" stroke="#0284c7" stroke-width="1.4"/>
    <path d="M24 25 V31 M21 28 H27" stroke="#0284c7" stroke-width="2.2" stroke-linecap="round"/>
  </g>`,
  sterile_cup: `<g>
    <ellipse cx="24" cy="37" rx="16" ry="4.5" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.8"/>
    <path d="M12 18 H34 V29 C34 34 29.5 36 23 36 C16.5 36 12 34 12 29 Z" fill="#f8fafc" stroke="#1e293b" stroke-width="2.2"/>
    <path d="M34 20 H38 C40 20 40 29 38 29 H34" fill="none" stroke="#1e293b" stroke-width="2.2"/>
    <path d="M19 10 L21 13 L24 11 L21 14 L23 16 L19 14 L16 16 L18 13 Z" fill="#38bdf8"/>
    <path d="M31 8 L33 11 L36 11 L33 13 L34 16 L31 14 L28 16 L29 13 Z" fill="#ffd166"/>
  </g>`,
  sparkle_clean: `<g>
    <path d="M24 5 L28 19 L42 23 L28 27 L24 41 L20 27 L6 23 L20 19 Z" fill="#45d19e" stroke="#0c3d2d" stroke-width="2"/>
    <circle cx="36" cy="11" r="3" fill="#ffd166"/>
    <circle cx="11" cy="36" r="2.5" fill="#ffd166"/>
  </g>`,
  qris_matrix: `<g>
    <rect x="4" y="4" width="40" height="40" rx="4" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
    <rect x="8" y="8" width="11" height="11" fill="none" stroke="#0f172a" stroke-width="2.4"/>
    <rect x="11.5" y="11.5" width="4" height="4" fill="#0f172a"/>
    <rect x="29" y="8" width="11" height="11" fill="none" stroke="#0f172a" stroke-width="2.4"/>
    <rect x="32.5" y="11.5" width="4" height="4" fill="#0f172a"/>
    <rect x="8" y="29" width="11" height="11" fill="none" stroke="#0f172a" stroke-width="2.4"/>
    <rect x="11.5" y="32.5" width="4" height="4" fill="#0f172a"/>
    <rect x="22" y="11" width="4" height="4" fill="#0f172a"/>
    <rect x="22" y="18" width="4" height="7" fill="#dc2626"/>
    <rect x="11" y="22" width="7" height="4" fill="#0f172a"/>
    <rect x="28" y="22" width="5" height="4" fill="#0f172a"/>
    <rect x="36" y="22" width="4" height="7" fill="#0f172a"/>
    <rect x="22" y="29" width="5" height="5" fill="#0f172a"/>
    <rect x="29" y="32" width="5" height="8" fill="#0f172a"/>
    <rect x="36" y="34" width="4" height="6" fill="#dc2626"/>
  </g>`,
  badge_ok: `<g>
    <circle cx="24" cy="24" r="18" fill="#16a34a" stroke="#052e16" stroke-width="2.4"/>
    <path d="M15 24.5 L21.5 31 L34 17.5" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`,
  badge_pending: `<g>
    <circle cx="24" cy="24" r="18" fill="#f59e0b" stroke="#451a03" stroke-width="2.4"/>
    <path d="M24 13 V25 L32 29" fill="none" stroke="#1c1917" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`,
  mcb_on: `<g>
    <rect x="9" y="5" width="30" height="38" rx="4" fill="#1e293b" stroke="#45d19e" stroke-width="2.2"/>
    <rect x="15" y="10" width="18" height="28" rx="2.5" fill="#0f172a"/>
    <rect x="16.5" y="12" width="15" height="12" rx="2" fill="#22c55e" stroke="#dcfce7" stroke-width="1.4"/>
    <circle cx="24" cy="33" r="3" fill="#45d19e"/>
  </g>`,
  mcb_tripped: `<g>
    <rect x="9" y="5" width="30" height="38" rx="4" fill="#2b1215" stroke="#ef4444" stroke-width="2.2"/>
    <rect x="15" y="10" width="18" height="28" rx="2.5" fill="#140708"/>
    <rect x="16.5" y="24" width="15" height="12" rx="2" fill="#ef4444" stroke="#fee2e2" stroke-width="1.4"/>
    <circle cx="24" cy="15" r="3" fill="#f87171"/>
  </g>`,
  bolt_crank: `<g>
    <polygon points="27,4 11,26 23,26 19,44 37,21 25,21" fill="#ffd166" stroke="#451a03" stroke-width="2.2" stroke-linejoin="round"/>
  </g>`,
  live_cam: `<g>
    <rect x="6" y="13" width="26" height="22" rx="4" fill="#1f2937" stroke="#f43f5e" stroke-width="2.2"/>
    <polygon points="32,19 43,13 43,35 32,29" fill="#374151" stroke="#f43f5e" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="19" cy="24" r="6" fill="#38bdf8" stroke="#0f172a" stroke-width="1.8"/>
    <circle cx="12" cy="18" r="2.2" fill="#ef4444"/>
  </g>`,
  check_badge: `<g>
    <circle cx="24" cy="24" r="17" fill="#2ca57d" stroke="#0b3b2c" stroke-width="2.2"/>
    <path d="M15 24 L21 30 L33 17" fill="none" stroke="#ffffff" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`
};

export function getMinigameSvgIcon(name, size = 40) {
  const inner = SVG_ICON_DEFS[name] || SVG_ICON_DEFS.sparkle_clean;
  return `<svg class="mg-svg-icon" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;
}

export function showMinigameResult(root, id, won, extra, state, onProceed) {
  let stopComedy = () => {};
  const finishWithCleanup = (payload) => {
    stopComedy();
    onProceed(payload);
  };

  const mc = MINIGAME_CONSEQUENCES;
  const mgWinPts = ENDLESS_SCORE_BALANCE.weights.perMinigameWin;

  if (id === 'day3_ormas' && !won) {
    const bondFx = getBondEffects(state);
    const payNeed = Math.round(mc.day3_ormas.losePay.illegalSurcharge * (1 - (bondFx.crisisPenaltyReduction || 0)));
    const payAmt = formatRp(payNeed);
    const canPay = (state?.kas || 0) >= payNeed;
    const ormasChoicesHtml = `
      <div class="decision-banner" style="margin-top:0;">
        <span>⚡ WAJIB PILIH 1 KEPUTUSAN</span>
        <span class="decision-banner-tag">KLIK 1 KARTU</span>
      </div>
      <div class="ba-options">
        <button id="ormas-pay" class="ba-option-btn" ${!canPay ? 'disabled' : ''}>
          <div class="decision-card-head">
            <span class="decision-num">1</span>
            <div class="ba-option-title">${renderMinigamePixelIcon('coin', '', 16)} Bayar Uang Damai</div>
          </div>
          <div class="decision-chips">
            <span class="decision-chip neg">Kas -${payAmt}</span>
            <span class="decision-chip neg">Percaya ${mc.day3_ormas.losePay.percaya}</span>
            <span class="decision-chip pos">Ormas Pergi</span>
          </div>
          <div class="decision-card-foot">
            <span class="decision-card-cta ${!canPay ? 'locked' : ''}">${!canPay ? 'KAS KURANG' : 'PILIH INI →'}</span>
          </div>
        </button>
        <button id="ormas-refuse" class="ba-option-btn">
          <div class="decision-card-head">
            <span class="decision-num">2</span>
            <div class="ba-option-title">${renderMinigamePixelIcon('stamp_fake', '', 16)} Tolak Bayar</div>
          </div>
          <div class="decision-chips">
            <span class="decision-chip pos">Kas Rp0</span>
            <span class="decision-chip neg">Tamu -35% Hari Ini</span>
          </div>
          <div class="decision-card-foot">
            <span class="decision-card-cta">PILIH INI →</span>
          </div>
        </button>
      </div>
    `;
    stopComedy = mountPostMinigameCutsceneStage(root, id, false, {
      headline: 'Ormas Menekan Awen di Depan Ruko!',
      customSummaryHtml: ormasChoicesHtml,
      onSummaryMount: (panelEl) => {
        const payBtn = panelEl.querySelector('#ormas-pay');
        const refBtn = panelEl.querySelector('#ormas-refuse');
        if (payBtn) {
          payBtn.onclick = () => {
            if (!canPay) return;
            sfx.click();
            finishWithCleanup({ ormasChoice: 'pay' });
          };
        }
        if (refBtn) {
          refBtn.onclick = () => {
            sfx.click();
            finishWithCleanup({ ormasChoice: 'refuse' });
          };
        }
      }
    });
    return;
  }

  if (id === 'day5_rats' && !won) {
    const ratDiscardLossPct = Math.round((1 - mc.day5_rats.loseDiscard.stockKeepRatio) * 100);
    const ratsChoicesHtml = `
      <div class="decision-banner" style="margin-top:0;">
        <span>⚡ WAJIB PILIH 1 KEPUTUSAN</span>
        <span class="decision-banner-tag">KLIK 1 KARTU</span>
      </div>
      <div class="ba-options">
        <button id="rats-discard" class="ba-option-btn">
          <div class="decision-card-head">
            <span class="decision-num">1</span>
            <div class="ba-option-title">${renderMinigamePixelIcon('broom', '', 16)} Buang Bahan Kotor</div>
          </div>
          <div class="decision-chips">
            <span class="decision-chip neg">Stok -${ratDiscardLossPct}%</span>
            <span class="decision-chip pos">Percaya Aman</span>
            <span class="decision-chip info">Data +${mc.day5_rats.loseDiscard.data}</span>
          </div>
          <div class="decision-card-foot">
            <span class="decision-card-cta">PILIH INI →</span>
          </div>
        </button>
        <button id="rats-serve" class="ba-option-btn">
          <div class="decision-card-head">
            <span class="decision-num">2</span>
            <div class="ba-option-title">${renderMinigamePixelIcon('warning', '', 16)} Tetap Sajikan Stok</div>
          </div>
          <div class="decision-chips">
            <span class="decision-chip warn">Stok Utuh</span>
            <span class="decision-chip neg">Percaya ${mc.day5_rats.loseServe.percaya}</span>
            <span class="decision-chip neg">Kepuasan Jatuh</span>
          </div>
          <div class="decision-card-foot">
            <span class="decision-card-cta">PILIH INI →</span>
          </div>
        </button>
      </div>
    `;
    stopComedy = mountPostMinigameCutsceneStage(root, id, false, {
      headline: `${ratDiscardLossPct}% Stok Kopi & Roti Sisa Terkontaminasi!`,
      customSummaryHtml: ratsChoicesHtml,
      onSummaryMount: (panelEl) => {
        const discardBtn = panelEl.querySelector('#rats-discard');
        const serveBtn = panelEl.querySelector('#rats-serve');
        if (discardBtn) discardBtn.onclick = () => { sfx.click(); finishWithCleanup({ ratChoice: 'discard' }); };
        if (serveBtn) serveBtn.onclick = () => { sfx.click(); finishWithCleanup({ ratChoice: 'serve' }); };
      }
    });
    return;
  }

  const jukirCutPct = Math.round(CLOSING_BALANCE.jukirRevenueCutRate * 100);
  const d4LossPct = Math.round((1 - mc.day4_traffic.lose.stockKeepRatio) * 100);
  const blackoutLossPct = Math.round((1 - mc.endless_blackout.lose.stockKeepRatio) * 100);

  const summaries = {
    day1_banner: {
      win: `Spanduk Bryan malah terbang nempel di mukanya sendiri! Papan menu Hok Seng menarik +20% pelanggan pagi. Data +${mc.day1_banner.win.data}!`,
      lose: 'Spanduk Bryan tetap menutupi ruko! Pelanggan pagi turun 30%.'
    },
    day2_jukir: {
      win: 'Warga & Ibu-Ibu langsung ngejar dan gebukin Jukir Pungli sampai kabur pusing! Parkir gratis aman & Biaya Siluman Rp0!',
      lose: `Juru parkir liar bercokol seharian! Kepuasan turun 15% & ${jukirCutPct}% omzet terpotong setoran liar!`
    },
    day3_ormas: {
      win: `Warga sekampung demo mengepung dan menggoyang Posko Ormas sampai mau hancur! Bos Ormas kibarin bendera putih & kabur! Data +${mc.day3_ormas.win.data}, Percaya +${mc.day3_ormas.win.percaya}!`,
      lose: 'Negosiasi gagal.'
    },
    day4_traffic: {
      win: 'Pikap nge-drift mulus lewat gang tikus bikin ayam loncat! Pasokan segar tiba 100% tepat waktu!',
      lose: `Pasokan terlambat! ${d4LossPct}% es batu mencair & susu rusak. Es Kopi & Telur terkunci sesi pagi!`
    },
    day5_rats: {
      win: 'Kucing Mochi & Awen mengusir seluruh pasukan tikus sampai kibarin bendera putih! 100% stok kemarin selamat!',
      lose: 'Tikus merusak gudang.'
    },
    day6_audit: {
      win: `Mafia Tanah panik kabur malah kesandung ember pel & langsung diborgol! Kedai aman, Data +${mc.day6_audit.win.data}, Percaya +${mc.day6_audit.win.percaya}!`,
      lose: `Gagal membuktikan pemalsuan! Uang damai ${formatRp(mc.day6_audit.lose.illegalSurcharge)} keluar & 50% meja diblokir seharian!`
    },
    day7_duel: {
      win: 'SKAKMAT! Palu Bu Ratna diketok sah, kacamata Bryan melayang & cek lelangnya sobek! Menuju Evaluasi Akhir Bank!',
      lose: 'GAGAL VERIFIKASI DATA! Awen gelagapan di depan Bu Ratna. Terkunci ke jalur Bad Ending!'
    },
    endless_espresso_rush: {
      win: `Tekanan ketel stabil sempurna! Kecepatan seduh minuman +22% hari ini & +${mgWinPts} Skor Endless!`,
      lose: `Ketel uap meledak! Biaya servis darurat -${formatRp(mc.endless_espresso_rush.lose.illegalSurcharge)} & seduhan minuman melambat seharian!`
    },
    endless_bpom_inspect: {
      win: `Sertifikat Higienis A+ diraih! Percaya +${mc.endless_bpom_inspect.win.percaya}, bonus tips +15% hari ini, & +${mgWinPts} Skor Endless!`,
      lose: `Kena sanksi Sidak Dinas! Denda kebersihan -${formatRp(mc.endless_bpom_inspect.lose.illegalSurcharge)} & Percaya ${mc.endless_bpom_inspect.lose.percaya}!`
    },
    endless_fake_qris: {
      win: `Seluruh struk QRIS editan terbongkar! Kas aman 100%, Data +${mc.endless_fake_qris.win.data}, & +${mgWinPts} Skor Endless!`,
      lose: `Kecolongan struk QRIS palsu! Kebocoran kas -${formatRp(mc.endless_fake_qris.lose.illegalSurcharge)} masuk Biaya Siluman!`
    },
    endless_blackout: {
      win: `Genset darurat stabil 100%! Semua stok es & susu terselamatkan +${mgWinPts} Skor Endless!`,
      lose: `Listrik padam berkepanjangan! ${blackoutLossPct}% stok es & susu rusak + biaya solar darurat -${formatRp(mc.endless_blackout.lose.illegalSurcharge)}!`
    },
    endless_flash_viral: {
      win: `Pesanan viral tersaji kilat! Traffic pelanggan +35%, bonus tips +${formatRp(mc.endless_flash_viral.win.cash)}, & +${mgWinPts} Skor Endless!`,
      lose: `Antrean viral berantakan & kena review buruk! Percaya ${mc.endless_flash_viral.lose.percaya} & pelanggan turun -20% hari ini!`
    }
  };

  const text = summaries[id] ? (won ? summaries[id].win : summaries[id].lose) : '';

  stopComedy = mountPostMinigameCutsceneStage(root, id, won, {
    headline: extra?.headline || (won ? 'Krisis Lapangan Teratasi!' : 'Dampak Operasional Berlaku Hari Ini'),
    summaryText: text,
    onContinue: () => finishWithCleanup({})
  });
}

// Instant Preview Helper so Win & Lose anime cutscenes can be tested directly without playing full game!
export function previewMinigameResultCutscene(modalEl, contentEl, id = 'day1_banner', won = true, state = null) {
  if (!modalEl || !contentEl) return () => {};
  modalEl.classList.remove('hidden');
  const mc = MINIGAME_CONSEQUENCES;
  const jukirCutPct = Math.round(CLOSING_BALANCE.jukirRevenueCutRate * 100);
  const d4LossPct = Math.round((1 - mc.day4_traffic.lose.stockKeepRatio) * 100);
  const previewTexts = {
    day1_banner: {
      win: `Spanduk Bryan malah terbang nempel di mukanya sendiri! Papan menu Hok Seng menarik +20% pelanggan pagi. Data +${mc.day1_banner.win.data}!`,
      lose: 'Spanduk Bryan tetap menutupi ruko! Pelanggan pagi turun 30%.'
    },
    day2_jukir: {
      win: 'Warga & Ibu-Ibu langsung ngejar dan gebukin Jukir Pungli sampai kabur pusing! Parkir gratis aman & Biaya Siluman Rp0!',
      lose: `Juru parkir liar bercokol seharian! Kepuasan turun 15% & ${jukirCutPct}% omzet terpotong setoran liar!`
    },
    day3_ormas: {
      win: `Warga sekampung demo mengepung Posko Ormas! Bos Ormas kibarin bendera putih & kabur! Data +${mc.day3_ormas.win.data}, Percaya +${mc.day3_ormas.win.percaya}!`,
      lose: `Waktu habis! Ormas menyodorkan kwitansi damai ${formatRp(mc.day3_ormas.losePay.illegalSurcharge)} atau memblokade pelanggan -35%.`
    },
    day4_traffic: {
      win: 'Pikap nge-drift mulus lewat gang tikus bikin ayam loncat! Pasokan segar tiba 100% tepat waktu!',
      lose: `Pasokan terlambat! ${d4LossPct}% es batu mencair & susu rusak. Es Kopi & Telur terkunci sesi pagi!`
    },
    day5_rats: {
      win: 'Kucing Mochi & Awen mengusir seluruh pasukan tikus sampai kibarin bendera putih! 100% stok kemarin selamat!',
      lose: `Gudang terbobol! ${Math.round((1 - mc.day5_rats.loseDiscard.stockKeepRatio) * 100)}% stok kopi & roti terkontaminasi — pilih buang higienis atau nekat sajikan.`
    },
    day6_audit: {
      win: `Mafia Tanah panik kabur malah kesandung ember pel & langsung diborgol! Kedai aman, Data +${mc.day6_audit.win.data}, Percaya +${mc.day6_audit.win.percaya}!`,
      lose: `Gagal membuktikan pemalsuan! Uang damai ${formatRp(mc.day6_audit.lose.illegalSurcharge)} keluar & 50% meja diblokir seharian!`
    },
    day7_duel: {
      win: 'SKAKMAT! Palu Bu Ratna diketok sah, kacamata Bryan melayang & cek lelangnya sobek! Menuju Evaluasi Akhir Bank!',
      lose: 'GAGAL VERIFIKASI DATA! Awen gelagapan di depan Bu Ratna. Terkunci ke jalur Bad Ending!'
    },
    endless_espresso_rush: {
      win: `Tekanan ketel stabil sempurna! Kecepatan seduh minuman +22% hari ini & +${ENDLESS_SCORE_BALANCE.weights.perMinigameWin} Skor Endless!`,
      lose: `Ketel uap meledak! Biaya servis darurat -${formatRp(mc.endless_espresso_rush.lose.illegalSurcharge)} & seduhan minuman melambat seharian!`
    },
    endless_bpom_inspect: {
      win: `Sertifikat Higienis A+ diraih! Percaya +${mc.endless_bpom_inspect.win.percaya}, bonus tips +15% hari ini, & +${ENDLESS_SCORE_BALANCE.weights.perMinigameWin} Skor Endless!`,
      lose: `Kena sanksi Sidak Dinas! Denda kebersihan -${formatRp(mc.endless_bpom_inspect.lose.illegalSurcharge)} & Percaya ${mc.endless_bpom_inspect.lose.percaya}!`
    },
    endless_fake_qris: {
      win: `Seluruh struk QRIS editan terbongkar! Kas aman 100%, Data +${mc.endless_fake_qris.win.data}, & +${ENDLESS_SCORE_BALANCE.weights.perMinigameWin} Skor Endless!`,
      lose: `Kecolongan struk QRIS palsu! Kebocoran kas -${formatRp(mc.endless_fake_qris.lose.illegalSurcharge)} masuk Biaya Siluman!`
    },
    endless_blackout: {
      win: `Genset darurat stabil 100%! Semua stok es & susu terselamatkan +${ENDLESS_SCORE_BALANCE.weights.perMinigameWin} Skor Endless!`,
      lose: `Listrik padam berkepanjangan! ${Math.round((1 - mc.endless_blackout.lose.stockKeepRatio) * 100)}% stok es & susu rusak + biaya solar darurat -${formatRp(mc.endless_blackout.lose.illegalSurcharge)}!`
    },
    endless_flash_viral: {
      win: `Pesanan viral tersaji kilat! Traffic pelanggan +35%, bonus tips +${formatRp(mc.endless_flash_viral.win.cash)}, & +${ENDLESS_SCORE_BALANCE.weights.perMinigameWin} Skor Endless!`,
      lose: `Antrean viral berantakan & kena review buruk! Percaya ${mc.endless_flash_viral.lose.percaya} & pelanggan turun -20% hari ini!`
    }
  };
  const txt = previewTexts[id]
    ? (won ? previewTexts[id].win : previewTexts[id].lose)
    : (won ? 'Mode Preview Cutscene Kemenangan.' : 'Mode Preview Cutscene Kekalahan.');

  return mountPostMinigameCutsceneStage(contentEl, id, won, {
    headline: won ? `Preview Kemenangan (${id})` : `Preview Kekalahan (${id})`,
    summaryText: txt,
    isPreview: true,
    onContinue: () => {
      modalEl.classList.add('hidden');
      contentEl.innerHTML = '';
    }
  });
}
