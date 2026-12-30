// KOHPITIAM — Phase 2 Big Ambitions Command Center Shell (Modular 7-Tab Controller + Partial DOM Updates)

import { ECONOMY_BALANCE } from '../../config/balanceConfig.js';
import { DAILY_BASE_OPEX, INGREDIENTS, MENUS, WEATHER_TYPES } from '../../data/gameData.js';
import {
  calculateBreakEvenAnalysis,
  calculateStockForecast,
  formatRp,
  getDayConfig,
  getEndlessWeeklyRent,
  getFurnitureEffects,
  getTableCapacity,
  getTeamStats,
  isTutorialDone,
  setTutorialDone
} from '../../engine/state.js';
import { getMenuIconUrl, renderPixelIconHtml } from '../../render/pixelArtAtlas.js';
import { sfx } from '../../engine/audio.js';
import { renderBaTerm } from '../baGlossary.js';
import { PREP_TAB_TO_TOUR, getTutorialSteps, hasTutorialScript } from '../../data/tutorialScripts.js';
import { closeActiveSpotlight, startSpotlightTutorial } from '../tutorialSpotlight.js';

import { renderBaTaskTab } from './baTaskTab.js';
import { renderStrategyLabTab } from './strategyTab.js';
import { renderSupplyMarketTab } from './supplyTab.js';
import { renderInteriorBuilderTab } from './interiorTab.js';
import { renderHrTab } from './hrTab.js';
import { renderEmpireTab } from './empireTab.js';
import { renderPricingBepTab } from './pricingTab.js';

export const PREP_TAB_RENDERERS = {
  batask: renderBaTaskTab,
  strategy: renderStrategyLabTab,
  supply: renderSupplyMarketTab,
  interior: renderInteriorBuilderTab,
  hr: renderHrTab,
  empire: renderEmpireTab,
  pricing: renderPricingBepTab
};

const WARTA_HEADLINES = [
  'Kopi Saring Tradisional Kembali Jadi Primadona Pekerja Pagi!',
  'Warga Keluhkan Parkir Liar di Kawasan Kuliner Pecinan!',
  'Hujan Deras Diprediksi Picu Lonjakan Minuman Hangat & Roti Bakar!',
  'Driver Ojol Serbu Kedai Kopi yang Parkirnya Gratis & Cepat!',
  'Tarif Impor Naik, Pengusaha Kopi Diminta Pintar Atur Harga!',
  'Gelombang Panas 36°C: Es Kopi Susu Jadi Incaran Mahasiswa!',
  'Sidang Kreditur Bank Digelar Siang Ini di Jalan Pecinan Raya!'
];

export function renderPrepScreen(container, state, callbacks) {
  const dayCfg = getDayConfig(state.day, state);
  const weather = WEATHER_TYPES[dayCfg.weather] || WEATHER_TYPES.normal;

  const buyQuantities = {};
  for (const ing of INGREDIENTS) buyQuantities[ing.id] = 10;

  // Default tab: BA Task if pending; else Interior on Sandbox Day 1 (when shop is empty!); else Supply Market
  const initialTab =
    dayCfg.baTask && !state.baTaskChoice
      ? 'batask'
      : state.mode === 'sandbox' && state.placedFurniture.length === 0
        ? 'interior'
        : 'supply';

  const uiState = {
    activeTab: initialTab,
    selectedFurnId: Object.keys(state.furnitureInventory || {}).find((k) => state.furnitureInventory[k] > 0) || null,
    hoverCell: null,
    selectedMapId: 'cabang_kampus',
    buyQuantities,
    cleanupCityMap: null,
    guideDismissed: false,
    visitedPricing: initialTab === 'pricing',
    didRestock: false
  };

  function cleanupActiveTab() {
    closeActiveSpotlight('tab_switch');
    if (uiState.cleanupCityMap) {
      uiState.cleanupCityMap();
      uiState.cleanupCityMap = null;
    }
  }

  function pulseElement(el) {
    if (!el || !el.classList) return;
    el.classList.remove('prep-impact-pulse');
    void el.offsetWidth;
    el.classList.add('prep-impact-pulse');
  }

  const promoteInterior = state.mode === 'sandbox' && state.placedFurniture.length === 0;
  const interiorTabHtml = `<button class="prep-tab" data-tab="interior">${renderPixelIconHtml('chair', '', 15)} Interior & Alat Dapur <span id="tab-badge-interior"></span></button>`;

  // Render outer shell ONCE; subsequent micro-clicks only update affected DOM nodes via refreshChrome()
  container.innerHTML = `
    <div class="prep-header">
      <div>
        <span class="pixel-badge ${state.mode === 'sandbox' ? 'gold' : ''}">
          ${state.mode === 'sandbox' ? `MODE SANDBOX • MINGGU ${Math.floor((state.day - 1) / 7) + 1}` : 'FASE 2: PAGI • PERENCANAAN, INTERIOR, HR & RESTOK'}
        </span>
        <h2 style="margin-top:6px;color:var(--gold-bright);">Hari ${state.day}: ${dayCfg.title}</h2>
      </div>
      <div class="prep-header-actions">
        <button id="btn-prep-tour-replay" type="button" class="btn btn-secondary dash-replay-btn" title="Putar ulang panduan tab ini">
          ? Panduan
        </button>
        <button id="btn-open-shop" class="btn btn-primary btn-lg" data-tour="prep-open-btn"></button>
      </div>
    </div>

    ${
      state.day === 1
        ? `<div id="prep-day1-guide" class="prep-guide-card">
            <div class="prep-guide-head">
              <div>
                <strong style="color:#4A2B18;font-size:13.5px;">${renderPixelIconHtml('compass', '', 15)} Panduan Singkat Hari 1 (3 Langkah Inti)</strong>
                <span style="font-size:12px;color:#422B1A;margin-left:8px;">Fokus pada tab <strong>Prioritas Hari Ini</strong> dulu; tab <strong>Ekspansi</strong> opsional.</span>
              </div>
              <button id="btn-dismiss-guide" class="btn btn-secondary" style="padding:3px 9px;font-size:12px;">Tutup Panduan</button>
            </div>
            <div class="prep-guide-steps">
              <button class="prep-guide-step" id="guide-step-1" data-jump="${state.mode === 'sandbox' ? 'interior' : 'batask'}">
                <span class="prep-guide-step-title" id="guide-step-1-title"></span>
                <span class="prep-guide-step-desc" id="guide-step-1-desc"></span>
              </button>
              <button class="prep-guide-step" id="guide-step-2" data-jump="supply">
                <span class="prep-guide-step-title" id="guide-step-2-title"></span>
                <span class="prep-guide-step-desc" id="guide-step-2-desc"></span>
              </button>
              <button class="prep-guide-step" id="guide-step-3" data-jump="pricing">
                <span class="prep-guide-step-title" id="guide-step-3-title"></span>
                <span class="prep-guide-step-desc" id="guide-step-3-desc"></span>
              </button>
            </div>
          </div>`
        : ''
    }

    <div id="prep-cause-effect-banner" class="prep-impact-banner hidden">
      <span id="prep-cause-effect-text"></span>
      <span class="pixel-badge gold" style="font-size:12px;padding:3px 8px;flex-shrink:0;">SEBAB → AKIBAT</span>
    </div>

    <div id="prep-no-tables-warn" class="story-alert-card" style="margin-bottom:14px;display:none;">
      ${renderPixelIconHtml('chair', '', 15)} <strong>Ruko Belum Punya Meja Dine-in!</strong> Buka tab <strong>Interior & Tata Ruang</strong> untuk membeli & memasang meja satu per satu di lantai ruko agar pelanggan bisa duduk makan/minum!
    </div>

    <div class="prep-tabs" data-tour="prep-tabs">
      <div class="prep-tab-group priority" data-tab-group="priority">
        <span class="prep-tab-group-label">${renderPixelIconHtml('star', '', 12)} Prioritas Hari Ini</span>
        ${dayCfg.baTask ? `<button class="prep-tab" data-tab="batask">${renderPixelIconHtml('clipboard', '', 15)} Tugas Analisis Bisnis <span id="tab-badge-batask"></span></button>` : ''}
        ${promoteInterior ? interiorTabHtml : ''}
        <button class="prep-tab" data-tab="supply">${renderPixelIconHtml('supply', '', 15)} Pasar Bahan Mentah <span id="tab-badge-supply"></span></button>
        <button class="prep-tab" data-tab="pricing">${renderPixelIconHtml('tag', '', 15)} Harga Jual, HPP & BEP</button>
      </div>
      <div class="prep-tab-group expansion" data-tab-group="expansion">
        <span class="prep-tab-group-label">${renderPixelIconHtml('bolt', '', 12)} Ekspansi Lanjutan</span>
        <button class="prep-tab" data-tab="strategy">${renderPixelIconHtml('strategy', '', 15)} Lab Strategi & Kebijakan <span id="tab-badge-strategy"></span></button>
        ${!promoteInterior ? interiorTabHtml : ''}
        <button class="prep-tab" data-tab="hr">${renderPixelIconHtml('users', '', 15)} Karyawan & Rekrutmen (<span id="tab-count-hr">0</span>)</button>
        <button class="prep-tab" data-tab="empire">${renderPixelIconHtml('map', '', 15)} Peta Cabang, Bank & Riset (<span id="tab-count-empire">1</span>)</button>
      </div>
    </div>

    <div class="prep-grid">
      <div id="prep-main-col"></div>

      <div id="prep-sidebar-col" data-tour="prep-sidebar">
        <div class="panel-card warta-paper-card">
          <div class="warta-masthead">
            <span>📰 WARTA PECINAN RAYA</span>
            <span class="mono">EDISI HARI ${state.day}</span>
          </div>
          <div class="warta-headline">${WARTA_HEADLINES[(state.day - 1) % 7]}</div>
          <div class="warta-hot-label">🔥 MENU PALING DICARI CUACA INI:</div>
          <div id="sidebar-warta-hot-strip" class="warta-hot-strip"></div>
        </div>

        <div class="panel-card" style="border-color:var(--info);">
          <h3>${weather.icon} Prakiraan Cuaca & Permintaan <span class="mono">${weather.temp}</span></h3>
          <p style="font-size:13px;line-height:1.5;color:var(--text-light);margin-bottom:10px;">
            <strong>${weather.name}</strong> — ${weather.desc}
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12px;">
            <span class="pixel-badge">Makan di Tempat ${Math.round(weather.dineInRatio * 100)}%</span>
            <span class="pixel-badge gold">Bungkus / Pesan Antar ${Math.round(weather.takeOutRatio * 100)}%</span>
            <span id="sidebar-expected-cust" class="pixel-badge"></span>
          </div>
        </div>

        <div id="sidebar-bep-card" class="panel-card" style="border-color:var(--border-gold);">
          <h3>🧮 Ringkasan ${renderBaTerm('bep', 'Titik Impas (BEP)')}</h3>
          <div id="sidebar-bep-body" style="display:flex;flex-direction:column;gap:6px;font-size:13px;"></div>
        </div>

        <div id="sidebar-ops-card" class="panel-card">
          <h3>🏪 Ringkasan Operasional Ruko</h3>
          <div id="sidebar-ops-body" style="display:flex;flex-direction:column;gap:6px;font-size:13px;"></div>
          ${
            state.mode === 'sandbox'
              ? `<button id="btn-endless-retire" class="btn btn-secondary" style="margin-top:8px;width:100%;font-size:12px;border-color:rgba(255,209,102,0.45);color:#ffe28a;">
                   🏳️ Akhiri Sesi & Catat Skor ke Papan Skor
                 </button>`
              : ''
          }
        </div>
      </div>
    </div>
  `;

  const mainCol = container.querySelector('#prep-main-col');
  const openBtn = container.querySelector('#btn-open-shop');
  const tourReplayBtn = container.querySelector('#btn-prep-tour-replay');
  const noTablesWarn = container.querySelector('#prep-no-tables-warn');
  const guideCard = container.querySelector('#prep-day1-guide');
  const impactBanner = container.querySelector('#prep-cause-effect-banner');
  const impactText = container.querySelector('#prep-cause-effect-text');
  const bepCard = container.querySelector('#sidebar-bep-card');
  const opsCard = container.querySelector('#sidebar-ops-card');
  const tabBtns = [...container.querySelectorAll('.prep-tab')];
  const badgeBaTask = container.querySelector('#tab-badge-batask');
  const badgeSupply = container.querySelector('#tab-badge-supply');
  const badgeStrategy = container.querySelector('#tab-badge-strategy');
  const badgeInterior = container.querySelector('#tab-badge-interior');
  const countHr = container.querySelector('#tab-count-hr');
  const countEmpire = container.querySelector('#tab-count-empire');
  const wartaStrip = container.querySelector('#sidebar-warta-hot-strip');
  const expectedCustEl = container.querySelector('#sidebar-expected-cust');
  const bepBody = container.querySelector('#sidebar-bep-body');
  const opsBody = container.querySelector('#sidebar-ops-body');

  let lastSnap = null;

  function computeTotalStockGap(forecast) {
    let gapSum = 0;
    for (const ing of INGREDIENTS) {
      const need = forecast.needed?.[ing.id] || 0;
      const cur = state.stock?.[ing.id] || 0;
      if (need > cur) gapSum += Math.ceil(need - cur);
    }
    return gapSum;
  }

  function refreshChrome(reason = '') {
    const needsBaTask = Boolean(dayCfg.baTask && !state.baTaskChoice);
    const furnEff = getFurnitureEffects(state);
    const team = getTeamStats(state);
    const bep = calculateBreakEvenAnalysis(state);
    const forecast = calculateStockForecast(state);
    const totalStockGap = computeTotalStockGap(forecast);
    const speedPct = Math.round(team.speedMult * 100);
    const invTotal = Object.values(state.furnitureInventory || {}).reduce((a, b) => a + b, 0);
    const noTablesWarning = furnEff.tableSlots.length === 0;

    // Live cause-and-effect delta detection (highlights BEP, fixed cost, margin, stock need, or speed shifts!)
    if (lastSnap) {
      const dBep = bep.bepUnits - lastSnap.bepUnits;
      const dFixed = bep.fixedDailyCost - lastSnap.fixedDailyCost;
      const dCm = bep.avgContributionMargin - lastSnap.avgContributionMargin;
      const dGap = totalStockGap - lastSnap.totalStockGap;
      const dSpeed = speedPct - lastSnap.speedPct;
      if (dGap < 0) uiState.didRestock = true;

      const diffs = [];
      if (dFixed !== 0) diffs.push(`Biaya Tetap ${dFixed > 0 ? '+' : ''}${formatRp(dFixed)}/hr`);
      if (dCm !== 0) diffs.push(`Margin Kontribusi ${dCm > 0 ? '+' : ''}${formatRp(dCm)}/porsi`);
      if (dBep !== 0) diffs.push(`BEP ${lastSnap.bepUnits} → ${bep.bepUnits} porsi`);
      if (dGap !== 0) diffs.push(`Kebutuhan Stok ${lastSnap.totalStockGap} → ${totalStockGap} unit`);
      if (dSpeed !== 0) diffs.push(`Kecepatan Tim ${lastSnap.speedPct}% → ${speedPct}%`);

      if (diffs.length > 0 && impactBanner && impactText) {
        const label = reason ? `<strong>${reason}:</strong> ` : '<strong>Dampak Keputusan:</strong> ';
        impactText.innerHTML = `💡 ${label}${diffs.join(' • ')}`;
        impactBanner.classList.remove('hidden');
        pulseElement(impactBanner);
        if (dBep !== 0 || dFixed !== 0 || dCm !== 0) pulseElement(bepCard);
        if (dSpeed !== 0) pulseElement(opsCard);
      }
    }
    lastSnap = {
      bepUnits: bep.bepUnits,
      fixedDailyCost: bep.fixedDailyCost,
      avgContributionMargin: bep.avgContributionMargin,
      totalStockGap,
      speedPct
    };

    // Header CTA button
    if (openBtn) {
      openBtn.className = `btn ${needsBaTask ? 'btn-decision-lock' : 'btn-primary'} btn-lg`;
      openBtn.title = needsBaTask
        ? 'Pilih 1 keputusan harian dulu sebelum buka kedai'
        : 'Buka kedai untuk memulai operasional harian';
      openBtn.textContent = needsBaTask
        ? '🔒 Pilih 1 keputusan dulu →'
        : `☕ BUKA KEDAI (${dayCfg.closeHour <= 12 ? '06:30–12:00' : '06:30–17:00'}) →`;
    }

    // Day 1 Interactive Guide steps (partial DOM update!)
    if (guideCard) {
      guideCard.classList.toggle('hidden', uiState.guideDismissed);
      if (!uiState.guideDismissed) {
        const s1Done = state.mode === 'sandbox' ? !noTablesWarning : !needsBaTask;
        const s2Done = totalStockGap === 0 || uiState.didRestock;
        const s3Done = uiState.visitedPricing;
        const stepData = [
          {
            id: 'guide-step-1',
            done: s1Done,
            title: state.mode === 'sandbox' ? `${s1Done ? '✅' : '1.'} Pasang Meja Pertama` : `${s1Done ? '✅' : '1.'} Pilih Tugas Analisis Bisnis`,
            desc: state.mode === 'sandbox'
              ? (s1Done ? 'Meja dine-in terpasang siap menerima pelanggan.' : 'Buka tab Interior & pasang meja awal gratis dari Pak Hok.')
              : (s1Done ? 'Keputusan bisnis pagi Hari 1 sudah ditetapkan.' : 'Pilih strategi menu Pareto vs Warisan untuk buka kedai.')
          },
          {
            id: 'guide-step-2',
            done: s2Done,
            title: `${s2Done ? '✅' : '2.'} Cek & Isi Stok Bahan`,
            desc: totalStockGap > 0
              ? `Masih kurang ${totalStockGap} unit untuk estimasi ~${forecast.expectedCustomers} pelanggan.`
              : `Stok cukup untuk melayani ~${forecast.expectedCustomers} pelanggan hari ini!`
          },
          {
            id: 'guide-step-3',
            done: s3Done,
            title: `${s3Done ? '✅' : '3.'} Tinjau Harga, HPP & BEP`,
            desc: `Target impas saat ini ${bep.bepUnits} porsi/hari (Margin ${formatRp(bep.avgContributionMargin)}/porsi).`
          }
        ];
        for (const stItem of stepData) {
          const btn = container.querySelector(`#${stItem.id}`);
          const tEl = container.querySelector(`#${stItem.id}-title`);
          const dEl = container.querySelector(`#${stItem.id}-desc`);
          if (btn) btn.classList.toggle('done', stItem.done);
          if (tEl) tEl.textContent = stItem.title;
          if (dEl) dEl.textContent = stItem.desc;
        }
      }
    }

    // No-tables warning banner
    if (noTablesWarn) {
      noTablesWarn.style.display = noTablesWarning ? '' : 'none';
    }

    // Tab active state & badges
    tabBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === uiState.activeTab);
    });
    if (tourReplayBtn && tourReplayBtn.style) {
      const hasTour = Boolean(PREP_TAB_TO_TOUR[uiState.activeTab]);
      tourReplayBtn.style.display = hasTour ? '' : 'none';
    }
    if (badgeBaTask) {
      badgeBaTask.innerHTML = needsBaTask ? '<span class="tab-dot"></span>' : '✅';
    }
    if (badgeSupply) {
      badgeSupply.innerHTML =
        totalStockGap > 0
          ? `<span class="pixel-badge gold" style="padding:2px 6px;font-size:12px;">KURANG ${totalStockGap}</span>`
          : '✅';
    }
    if (badgeStrategy) {
      badgeStrategy.innerHTML = !state.baCaseChoice ? '<span class="tab-dot"></span>' : '✅';
    }
    if (badgeInterior) {
      badgeInterior.innerHTML =
        invTotal > 0
          ? `<span class="pixel-badge gold" style="padding:2px 6px;font-size:12px;">${invTotal} SIAP PASANG</span>`
          : '';
    }
    if (countHr) countHr.textContent = String(state.employees.length);
    if (countEmpire) countEmpire.textContent = String(1 + (state.branches?.length || 0));

    // Sidebar Warta hot strip
    if (wartaStrip) {
      wartaStrip.innerHTML = MENUS.filter(
        (m) =>
          state.enabledMenus[m.id] &&
          (dayCfg.weather === 'rain' ? m.temp === 'warm' : dayCfg.weather === 'hot' ? m.temp === 'cold' : m.core)
      )
        .slice(0, 3)
        .map(
          (m) => `
          <div class="warta-hot-pill">
            <img src="${getMenuIconUrl(m.id)}" alt="${m.name}" />
            <span>${m.name}</span>
          </div>`
        )
        .join('');
    }

    // Sidebar forecast badge
    if (expectedCustEl) {
      expectedCustEl.textContent = `Estimasi ~${forecast.expectedCustomers} Pelanggan`;
    }

    // Sidebar BEP card
    if (bepBody) {
      const avgHpp = Math.max(0, bep.avgPrice - bep.avgContributionMargin);
      const dailyOpex = DAILY_BASE_OPEX + (bep.furnitureUpkeep || 0);
      const opexTip = `Biaya rutin di luar bahan (listrik, air, gas).\nHari ini: dasar ${formatRp(DAILY_BASE_OPEX)} + alat ${formatRp(bep.furnitureUpkeep || 0)} = ${formatRp(dailyOpex)}.`;
      const cmTip = `Untung per porsi setelah potong bahan.\nHari ini: jual ${formatRp(bep.avgPrice)} - bahan ${formatRp(avgHpp)} = +${formatRp(bep.avgContributionMargin)}.`;
      const bepTip = `Minimal porsi biar biaya harian ketutup.\nHari ini: Biaya ${formatRp(bep.fixedDailyCost)} ÷ Untung ${formatRp(bep.avgContributionMargin)} = ${bep.bepUnits} porsi.`;
      bepBody.innerHTML = `
        <div style="font-size:12px;color:#FFE599;margin-bottom:2px;">BEP = minimal porsi biar modal balik</div>
        <div style="display:flex;justify-content:space-between;"><span>Total Biaya Tetap Harian</span><strong class="mono text-warn">${formatRp(bep.fixedDailyCost)}</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>• Gaji Karyawan (${state.employees.length} staf)</span><strong class="mono">${formatRp(bep.payroll)} / hari</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>• ${renderBaTerm('opex', 'OpEx & Listrik', opexTip)}</span><strong class="mono">${formatRp(dailyOpex)} / hari</strong></div>
        ${bep.rentProRata > 0 ? `<div style="display:flex;justify-content:space-between;"><span>• Pro-Rata Sewa Mingguan</span><strong class="mono">${formatRp(bep.rentProRata)} / hari</strong></div>` : ''}
        <div style="display:flex;justify-content:space-between;"><span>${renderBaTerm('margin_kontribusi', 'Untung/Porsi (Margin)', cmTip)}</span><strong class="mono text-good">${formatRp(bep.avgContributionMargin)} / porsi</strong></div>
        <div style="margin-top:6px;padding:8px 10px;background:rgba(44,165,125,0.16);border-radius:8px;display:flex;justify-content:space-between;align-items:center;">
          <span><strong>Target ${renderBaTerm('bep', 'BEP Harian', bepTip)}:</strong></span>
          <strong class="mono text-good" style="font-size:15px;">${bep.bepUnits} porsi (${formatRp(bep.bepRevenue)})</strong>
        </div>
      `;
    }

    // Sidebar operational summary card
    if (opsBody) {
      const activeRolesLabel = team.activeRoles?.length
        ? team.activeRoles.map((r) => `${r.icon} ${r.label}`).join(', ')
        : 'Solo (Awen)';
      const condCls = team.avgConditionPct >= 85 ? 'text-good' : team.avgConditionPct >= 70 ? 'text-warn' : 'text-danger';
      opsBody.innerHTML = `
        <div style="display:flex;justify-content:space-between;"><span>Meja & Kursi Terpasang</span><strong class="mono">${getTableCapacity(state)} Slot (${furnEff.totalSeats} kursi)</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>Furnitur Terpasang</span><strong class="mono">${state.placedFurniture.length} / 21 petak</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>Kecepatan Tim (Speed)</span><strong class="mono text-good">${speedPct}%</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>Kondisi Tim (⚡/😊)</span><strong class="mono ${condCls}">${team.avgConditionPct}% (${team.avgStamina}/${team.avgMorale})${team.restingCount ? ` • ${team.restingCount} cuti` : ''}</strong></div>
        <div style="display:flex;justify-content:space-between;gap:8px;"><span>Peran Aktif</span><strong style="text-align:right;font-size:12px;color:#b7ffd8;">${activeRolesLabel}</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>Proteksi ${renderBaTerm('fifo', 'Waste (FIFO)')}</span><strong class="mono">-${Math.round((1 - (1 - furnEff.wasteReduction) * (1 - team.wasteReduction)) * 100)}%</strong></div>
        ${
          state.mode === 'sandbox'
            ? `<div style="display:flex;justify-content:space-between;"><span>Sewa Ruko Berikutnya</span><strong class="mono text-warn">Hari ${Math.ceil(state.day / 7) * 7} (${formatRp(getEndlessWeeklyRent(state.day))})</strong></div>`
            : `<div style="display:flex;justify-content:space-between;"><span>Target ${renderBaTerm('solvabilitas', 'Solvabilitas H7')}</span><strong class="mono text-warn">${formatRp(ECONOMY_BALANCE.storyCashTarget)}</strong></div>`
        }
      `;
    }
  }

  const ctx = {
    state,
    dayCfg,
    weather,
    callbacks,
    uiState,
    refreshChrome,
    switchTab,
    mountActiveTab
  };

  function launchActiveTabTour({ auto = false } = {}) {
    const tourKey = PREP_TAB_TO_TOUR[uiState.activeTab];
    if (!tourKey || !hasTutorialScript(tourKey)) return null;
    if (auto && isTutorialDone(state, tourKey)) return null;
    const steps = getTutorialSteps(tourKey, { state, dayCfg });
    if (!steps.length) return null;
    return startSpotlightTutorial({
      tourKey,
      state,
      steps,
      scope: container,
      mountRoot: callbacks?.spotlightMountRoot || null,
      autoLaunch: auto,
      onComplete: () => setTutorialDone(state, tourKey, true),
      onSkip: () => setTutorialDone(state, tourKey, true)
    });
  }

  function mountActiveTab() {
    cleanupActiveTab();
    if (uiState.activeTab === 'pricing') uiState.visitedPricing = true;
    const renderer = PREP_TAB_RENDERERS[uiState.activeTab] || renderSupplyMarketTab;
    renderer(mainCol, ctx);
    refreshChrome();
    launchActiveTabTour({ auto: true });
  }

  if (tourReplayBtn) {
    tourReplayBtn.onclick = () => {
      const tourKey = PREP_TAB_TO_TOUR[uiState.activeTab];
      if (!tourKey) return;
      setTutorialDone(state, tourKey, false);
      sfx.click();
      launchActiveTabTour({ auto: false });
    };
  }

  function switchTab(tabId) {
    if (tabId === 'batask' && !dayCfg.baTask) tabId = 'supply';
    uiState.activeTab = tabId;
    mountActiveTab();
  }

  tabBtns.forEach((btn) => {
    btn.onclick = () => {
      if (uiState.activeTab === btn.dataset.tab) return;
      sfx.click();
      switchTab(btn.dataset.tab);
    };
  });

  if (guideCard) {
    const dismissBtn = guideCard.querySelector('#btn-dismiss-guide');
    if (dismissBtn) {
      dismissBtn.onclick = () => {
        uiState.guideDismissed = true;
        sfx.click();
        refreshChrome();
      };
    }
    guideCard.querySelectorAll('.prep-guide-step').forEach((stepBtn) => {
      stepBtn.onclick = () => {
        const dest = stepBtn.dataset.jump;
        if (!dest) return;
        sfx.click();
        switchTab(dest);
      };
    });
  }

  if (openBtn) {
    openBtn.onclick = () => {
      const needsBaTask = Boolean(dayCfg.baTask && !state.baTaskChoice);
      if (needsBaTask) {
        sfx.click();
        callbacks.toast('Pilih 1 keputusan harian dulu sebelum buka kedai!', 'warn');
        if (uiState.activeTab !== 'batask') {
          switchTab('batask');
        }
        const block = mainCol.querySelector('#ba-decision-block') || mainCol;
        if (block && typeof block.scrollIntoView === 'function') {
          block.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        if (block && block.classList) {
          block.classList.remove('decision-pulse');
          void block.offsetWidth;
          block.classList.add('decision-pulse');
        }
        return;
      }
      cleanupActiveTab();
      sfx.serve();
      callbacks.onOpenShop();
    };
  }

  const retireBtn = container.querySelector('#btn-endless-retire');
  if (retireBtn && callbacks.onEndlessRetire) {
    retireBtn.onclick = () => {
      if (window.confirm('Akhiri sesi Mode Endless sekarang dan masukkan namamu ke Papan Skor Database?')) {
        cleanupActiveTab();
        sfx.click();
        callbacks.onEndlessRetire();
      }
    };
  }

  mountActiveTab();
}
