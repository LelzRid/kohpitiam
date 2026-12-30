// KOHPITIAM — Prep Tab 2: Lab Strategi & Kebijakan Operasional Harian (Partial DOM Updates)

import { BUSINESS_POLICIES } from '../../data/gameData.js';
import { generateDailyBaConsultation } from '../../engine/state.js';
import { sfx } from '../../engine/audio.js';

export function renderStrategyLabTab(mainCol, ctx) {
  const { state, callbacks, refreshChrome } = ctx;
  if (!state.policies) {
    state.policies = { portionSop: 'standar', channelFocus: 'seimbang', happyHour: 'normal' };
  }
  const baCase = generateDailyBaConsultation(state);
  const caseChosen = Boolean(state.baCaseChoice);

  mainCol.innerHTML = `
    <div class="panel-card ba-task-card">
      <h3>
        <span>🧠 Fokus Hari ${state.day}: ${baCase.title}</span>
        <span class="pixel-badge gold">${baCase.badge}</span>
      </h3>
      <p style="font-size:13px;color:var(--text-light);margin-bottom:10px;">${baCase.symptom}</p>

      <div class="ba-diag-bars" data-tour="strategy-diag-bars">
        ${baCase.metrics
          .map(
            (mt) => `
            <div class="ba-diag-item">
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                <span>${mt.label}</span>
                <strong class="mono" style="color:${mt.col};">${mt.val}</strong>
              </div>
              <div class="mini-stock-bar-track">
                <div class="mini-stock-bar-fill" style="width:${mt.pct}%;background:${mt.col};"></div>
              </div>
            </div>`
          )
          .join('')}
      </div>

      <div id="strategy-decision-banner" class="decision-banner ${caseChosen ? 'resolved' : 'optional'}" data-tour="strategy-decision-banner">
        <span id="strategy-banner-text">${caseChosen ? '✅ STRATEGI HARI INI SUDAH DIPILIH' : '🎯 PILIH 1 STRATEGI HARI INI (BONUS DATA +1)'}</span>
        <span id="strategy-banner-tag" class="decision-banner-tag">${caseChosen ? '✓ DIPILIH' : 'OPSIONAL'}</span>
      </div>

      <div class="ba-options" data-tour="strategy-options">
        ${baCase.options
          .map((opt, idx) => {
            const selected = state.baCaseChoice === opt.id;
            const chips = Array.isArray(opt.chips)
              ? opt.chips
              : [{ text: opt.pro, tone: 'pos' }, { text: opt.con, tone: 'warn' }];
            const ctaText = selected ? '✓ DIPILIH' : caseChosen ? 'TERKUNCI' : 'PILIH INI →';
            return `
            <button class="ba-option-btn ba-case-btn ${selected ? 'selected' : ''}" data-case="${opt.id}" ${caseChosen ? 'disabled' : ''}>
              <div class="decision-card-head">
                <span class="decision-num">${idx + 1}</span>
                <div class="ba-option-title">${opt.title}</div>
              </div>
              <div class="decision-chips">
                ${chips.map((c) => `<span class="decision-chip ${c.tone || ''}">${c.text}</span>`).join('')}
              </div>
              <div class="decision-card-foot">
                <span class="decision-card-cta">${ctaText}</span>
              </div>
            </button>`;
          })
          .join('')}
      </div>

      <details class="decision-detail" data-tour="strategy-detail">
        <summary>ℹ️ Lihat Detail Dampak Tiap Pilihan</summary>
        ${baCase.options
          .map((opt, idx) => `<div style="margin-bottom:4px;"><strong>${idx + 1}. ${opt.title}:</strong> ${opt.pro} Risiko: ${opt.con}</div>`)
          .join('')}
      </details>
    </div>

    <div class="panel-card" data-tour="strategy-policies">
      <h3>⚖️ 3 Tuas Kebijakan Harian <span class="pixel-badge">UBAH KAPAN SAJA</span></h3>
      <p style="font-size:12.5px;color:var(--text-muted);margin-bottom:12px;">
        Pilih setelan di bawah lalu lihat perubahan Modal &amp; BEP di kanan.
      </p>

      <div class="policy-section">
        <div class="policy-sec-title">☕ 1. Standar Takaran & Kualitas Resep</div>
        <div class="policy-grid-3">
          ${BUSINESS_POLICIES.portionSop
            .map(
              (p) => `
              <button class="policy-card ${state.policies.portionSop === p.id ? 'active' : ''}" data-pkey="portionSop" data-pval="${p.id}">
                <div class="policy-card-icon">${p.icon}</div>
                <strong>${p.label}</strong>
                <span>${p.desc}</span>
              </button>`
            )
            .join('')}
        </div>
      </div>

      <div class="policy-section">
        <div class="policy-sec-title">📣 2. Fokus Kanal Penjualan</div>
        <div class="policy-grid-3">
          ${BUSINESS_POLICIES.channelFocus
            .map(
              (p) => `
              <button class="policy-card ${state.policies.channelFocus === p.id ? 'active' : ''}" data-pkey="channelFocus" data-pval="${p.id}">
                <div class="policy-card-icon">${p.icon}</div>
                <strong>${p.label}</strong>
                <span>${p.desc}</span>
              </button>`
            )
            .join('')}
        </div>
      </div>

      <div class="policy-section" style="margin-bottom:0;">
        <div class="policy-sec-title">🌅 3. Strategi Penutupan Sore (Antisipasi Bahan Basi)</div>
        <div class="policy-grid-2">
          ${BUSINESS_POLICIES.happyHour
            .map(
              (p) => `
              <button class="policy-card ${state.policies.happyHour === p.id ? 'active' : ''}" data-pkey="happyHour" data-pval="${p.id}">
                <div class="policy-card-icon">${p.icon}</div>
                <strong>${p.label}</strong>
                <span>${p.desc}</span>
              </button>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;

  const caseBtns = [...mainCol.querySelectorAll('.ba-case-btn')];
  const bannerEl = mainCol.querySelector('#strategy-decision-banner');
  const bannerTextEl = mainCol.querySelector('#strategy-banner-text');
  const bannerTagEl = mainCol.querySelector('#strategy-banner-tag');

  caseBtns.forEach((btn) => {
    btn.onclick = () => {
      if (state.baCaseChoice) return;
      const picked = baCase.options.find((o) => o.id === btn.dataset.case);
      if (!picked) return;
      state.baCaseChoice = picked.id;
      picked.apply(state);
      sfx.stamp();
      callbacks.toast(`🧠 Strategi diterapkan: ${picked.title}!`, 'good');
      // Partial DOM update: mark selected, update banner & CTA badges without wiping scroll
      caseBtns.forEach((b) => {
        const isSel = b.dataset.case === picked.id;
        b.disabled = true;
        b.classList.toggle('selected', isSel);
        const cta = b.querySelector('.decision-card-cta');
        if (cta) cta.textContent = isSel ? '✓ DIPILIH' : 'TERKUNCI';
      });
      if (bannerEl) {
        bannerEl.classList.remove('optional');
        bannerEl.classList.add('resolved');
      }
      if (bannerTextEl) bannerTextEl.textContent = '✅ STRATEGI HARI INI SUDAH DIPILIH';
      if (bannerTagEl) bannerTagEl.textContent = '✓ DIPILIH';
      callbacks.updateHud();
      refreshChrome();
    };
  });

  const policyBtns = [...mainCol.querySelectorAll('.policy-card')];
  policyBtns.forEach((btn) => {
    btn.onclick = () => {
      const key = btn.dataset.pkey;
      const val = btn.dataset.pval;
      if (state.policies[key] === val) return;
      state.policies[key] = val;
      sfx.click();
      // Partial DOM update: toggle only sibling policy buttons + refresh sidebar BEP
      policyBtns.forEach((b) => {
        if (b.dataset.pkey === key) {
          b.classList.toggle('active', b.dataset.pval === val);
        }
      });
      callbacks.updateHud();
      refreshChrome();
    };
  });
}
