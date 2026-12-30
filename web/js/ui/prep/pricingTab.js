// KOHPITIAM — Prep Tab 7: Studio Harga Jual, Modal Bahan (HPP) & Titik Impas (Partial DOM Updates)

import { PREP_BALANCE } from '../../config/balanceConfig.js';
import { DAILY_BASE_OPEX, MENUS } from '../../data/gameData.js';
import {
  calculateBreakEvenAnalysis,
  calculateMenuHPP,
  calculateMenuMargin,
  formatRp
} from '../../engine/state.js';
import { getIngredientIconUrl, getMenuIconUrl } from '../../render/pixelArtAtlas.js';
import { sfx } from '../../engine/audio.js';
import { renderBaTerm } from '../baGlossary.js';

export function renderPricingBepTab(mainCol, ctx) {
  const { state, refreshChrome } = ctx;
  const activeMenus = MENUS.filter((m) => state.enabledMenus[m.id]);
  const initBep = calculateBreakEvenAnalysis(state);
  const initAvgHpp = Math.max(0, initBep.avgPrice - initBep.avgContributionMargin);
  const initOpex = DAILY_BASE_OPEX + (initBep.furnitureUpkeep || 0);
  const hppTip = `Modal bahan mentah untuk bikin 1 porsi menu.\nHari ini: rata-rata ${formatRp(initAvgHpp)} dari harga jual ${formatRp(initBep.avgPrice)}.`;
  const cmTip = `Sisa untung per porsi setelah potong modal bahan.\nHari ini: jual ${formatRp(initBep.avgPrice)} - bahan ${formatRp(initAvgHpp)} = +${formatRp(initBep.avgContributionMargin)}.`;
  const bepTip = `Minimal porsi terjual biar biaya harian ketutup.\nHari ini: Biaya ${formatRp(initBep.fixedDailyCost)} ÷ Untung ${formatRp(initBep.avgContributionMargin)} = ${initBep.bepUnits} porsi.`;
  const opexTip = `Biaya rutin di luar bahan (listrik, air, gas).\nHari ini: dasar ${formatRp(DAILY_BASE_OPEX)} + listrik alat ${formatRp(initBep.furnitureUpkeep || 0)} = ${formatRp(initOpex)}.`;

  mainCol.innerHTML = `
    <div class="panel-card">
      <h3>🏷️ Harga Jual, ${renderBaTerm('hpp_live', 'HPP', hppTip)} (Modal Bahan) & ${renderBaTerm('bep', 'BEP', bepTip)} <span class="pixel-badge gold">HARGA PASAR LANGSUNG</span></h3>

      <div class="vis-bep-hero">
        <div class="vis-bep-tiles" data-tour="pricing-kpi-tiles">
          <div class="vis-bep-tile">
            <div class="vis-bep-icon">🧾</div>
            <div class="vis-bep-meta">
              <span>${renderBaTerm('opex', 'BIAYA TETAP & OPEX', opexTip)}</span>
              <small style="font-size:12px;color:#FFE599;">gaji + biaya rutin di luar bahan</small>
              <strong id="pricing-bep-fixed" class="mono"></strong>
            </div>
          </div>
          <div class="vis-bep-tile">
            <div class="vis-bep-icon">💰</div>
            <div class="vis-bep-meta">
              <span>${renderBaTerm('margin_kontribusi', 'MARGIN KONTRIBUSI', cmTip)}</span>
              <small style="font-size:12px;color:#FFE599;">untung per porsi potong bahan</small>
              <strong id="pricing-bep-cm" class="mono text-good"></strong>
            </div>
          </div>
          <div class="vis-bep-tile highlight">
            <div class="vis-bep-icon">⚖️</div>
            <div class="vis-bep-meta">
              <span>${renderBaTerm('bep', 'TITIK IMPAS (BEP)', bepTip)}</span>
              <small style="font-size:12px;color:#FFE599;">minimal porsi biar modal balik</small>
              <strong id="pricing-bep-units" class="mono text-good"></strong>
            </div>
          </div>
          <div class="vis-bep-tile">
            <div class="vis-bep-icon">🎯</div>
            <div class="vis-bep-meta">
              <span>TARGET OMZET IMPAS</span>
              <small style="font-size:12px;color:#FFE599;">minimal penjualan harian</small>
              <strong id="pricing-bep-rev" class="mono"></strong>
            </div>
          </div>
        </div>

        <div class="vis-bep-legend" data-tour="pricing-ratio-legend">
          <span id="pricing-bep-legend-hpp" style="color:#f4a261;"></span>
          <span id="pricing-bep-legend-profit" style="color:#45d19e;"></span>
        </div>
        <div class="vis-bep-ratio-bar" data-tour="pricing-ratio-track">
          <div id="pricing-bep-seg-hpp" class="vis-bep-seg hpp"></div>
          <div id="pricing-bep-seg-profit" class="vis-bep-seg profit"></div>
        </div>
      </div>

      <div class="pricing-visual-grid">
        ${activeMenus
          .map((m, idx) => {
            const dishImg = getMenuIconUrl(m.id);
            const recipeIcons = Object.keys(m.recipe || {})
              .map((ingId) => `<img src="${getIngredientIconUrl(ingId)}" alt="${ingId}" class="recipe-mini-img" title="${ingId}" />`)
              .join('');

            return `
              <div class="pricing-art-card" data-price-card="${m.id}" ${idx === 0 ? 'data-tour="pricing-first-menu"' : ''}>
                <div class="pricing-art-thumb">
                  <img src="${dishImg}" alt="${m.name}" class="pricing-dish-img" />
                  <span class="pricing-margin-ring mono"></span>
                </div>

                <div class="pricing-card-mid">
                  <div class="pricing-card-head">
                    <strong class="pricing-dish-name">${m.name}</strong>
                    <span class="vis-chip pricing-mood-chip" style="padding:2px 8px;font-size:12px;"></span>
                  </div>

                  <div class="pricing-recipe-row">
                    <div class="recipe-icon-group">${recipeIcons}</div>
                    <span class="pricing-hpp-text mono" style="font-size:12px;color:var(--text-muted);"></span>
                  </div>

                  <div class="pricing-split-bar" title="Perbandingan Modal Bahan vs Keuntungan per porsi">
                    <div class="pricing-split-hpp"></div>
                    <div class="pricing-split-profit"></div>
                  </div>
                  <div class="pricing-split-labels mono">
                    <span class="pricing-split-hpp-lbl" style="color:#f4a261;"></span>
                    <span class="pricing-split-cm-lbl text-good"></span>
                  </div>
                </div>

                <div class="pricing-card-ctrl">
                  <button class="qty-btn price-dec" data-menu="${m.id}">−</button>
                  <span class="pricing-price-val mono"></span>
                  <button class="qty-btn price-inc" data-menu="${m.id}">+</button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;

  // Cache DOM refs for true partial updates on every +/- price click
  const bepEls = {
    fixed: mainCol.querySelector('#pricing-bep-fixed'),
    cm: mainCol.querySelector('#pricing-bep-cm'),
    units: mainCol.querySelector('#pricing-bep-units'),
    rev: mainCol.querySelector('#pricing-bep-rev'),
    legHpp: mainCol.querySelector('#pricing-bep-legend-hpp'),
    legProfit: mainCol.querySelector('#pricing-bep-legend-profit'),
    segHpp: mainCol.querySelector('#pricing-bep-seg-hpp'),
    segProfit: mainCol.querySelector('#pricing-bep-seg-profit')
  };

  const cardRefs = new Map();
  mainCol.querySelectorAll('[data-price-card]').forEach((card) => {
    cardRefs.set(card.dataset.priceCard, {
      marginRing: card.querySelector('.pricing-margin-ring'),
      moodChip: card.querySelector('.pricing-mood-chip'),
      hppText: card.querySelector('.pricing-hpp-text'),
      splitHpp: card.querySelector('.pricing-split-hpp'),
      splitProfit: card.querySelector('.pricing-split-profit'),
      splitHppLbl: card.querySelector('.pricing-split-hpp-lbl'),
      splitCmLbl: card.querySelector('.pricing-split-cm-lbl'),
      priceVal: card.querySelector('.pricing-price-val')
    });
  });

  function syncBepHero() {
    const bep = calculateBreakEvenAnalysis(state);
    const avgHpp = Math.max(0, bep.avgPrice - bep.avgContributionMargin);
    const avgProfitPct = Math.min(95, Math.max(5, Math.round((bep.avgContributionMargin / Math.max(1, bep.avgPrice)) * 100)));
    const avgHppPct = 100 - avgProfitPct;

    if (bepEls.fixed) bepEls.fixed.textContent = formatRp(bep.fixedDailyCost);
    if (bepEls.cm) bepEls.cm.textContent = formatRp(bep.avgContributionMargin);
    if (bepEls.units) bepEls.units.textContent = `${bep.bepUnits} porsi / hari`;
    if (bepEls.rev) bepEls.rev.textContent = formatRp(bep.bepRevenue);
    if (bepEls.legHpp) bepEls.legHpp.innerHTML = `🟧 <strong>Modal Bahan (HPP):</strong> ${avgHppPct}% (${formatRp(avgHpp)})`;
    if (bepEls.legProfit) bepEls.legProfit.innerHTML = `🟩 <strong>Laba Kotor / Porsi:</strong> ${avgProfitPct}% (${formatRp(bep.avgContributionMargin)})`;
    if (bepEls.segHpp) {
      bepEls.segHpp.style.width = `${avgHppPct}%`;
      bepEls.segHpp.textContent = avgHppPct >= 14 ? `${avgHppPct}%` : '';
    }
    if (bepEls.segProfit) {
      bepEls.segProfit.style.width = `${avgProfitPct}%`;
      bepEls.segProfit.textContent = `Keuntungan ${avgProfitPct}%`;
    }

    const opexVal = DAILY_BASE_OPEX + (bep.furnitureUpkeep || 0);
    const liveTips = {
      hpp_live: `Modal bahan mentah untuk bikin 1 porsi menu.\nHari ini: rata-rata ${formatRp(avgHpp)} dari harga jual ${formatRp(bep.avgPrice)}.`,
      margin_kontribusi: `Sisa untung per porsi setelah potong modal bahan.\nHari ini: jual ${formatRp(bep.avgPrice)} - bahan ${formatRp(avgHpp)} = +${formatRp(bep.avgContributionMargin)}.`,
      bep: `Minimal porsi terjual biar biaya harian ketutup.\nHari ini: Biaya ${formatRp(bep.fixedDailyCost)} ÷ Untung ${formatRp(bep.avgContributionMargin)} = ${bep.bepUnits} porsi.`,
      opex: `Biaya rutin di luar bahan (listrik, air, gas).\nHari ini: dasar ${formatRp(DAILY_BASE_OPEX)} + listrik alat ${formatRp(bep.furnitureUpkeep || 0)} = ${formatRp(opexVal)}.`
    };
    mainCol.querySelectorAll('[data-ba-term]').forEach((el) => {
      const tip = liveTips[el.dataset.baTerm];
      if (tip) {
        el.dataset.tooltip = tip;
        el.title = tip;
      }
    });
  }

  function syncMenuCard(m) {
    const ref = cardRefs.get(m.id);
    if (!ref) return;
    const price = state.menuPrices[m.id];
    const hppIn = calculateMenuHPP(state, m.id, false);
    const hppOut = calculateMenuHPP(state, m.id, true);
    const margin = Math.round(calculateMenuMargin(state, m.id, false));
    const cmRp = price - hppIn;
    const hppPct = Math.min(92, Math.max(8, Math.round((hppIn / Math.max(1, price)) * 100)));
    const profitPct = 100 - hppPct;
    const pr = PREP_BALANCE.pricing;
    const mClass = margin >= pr.marginGoodMin ? 'margin-good' : margin >= pr.marginMidMin ? 'margin-mid' : 'margin-bad';
    const mood =
      price > m.basePrice * pr.moodExpensiveMult
        ? { cls: 'danger', txt: '😬 Mahal' }
        : price < m.basePrice * pr.moodCheapMult
          ? { cls: 'good', txt: '🔥 Laris' }
          : { cls: 'warn', txt: '😊 Pas' };

    if (ref.marginRing) {
      ref.marginRing.className = `pricing-margin-ring ${mClass} mono`;
      ref.marginRing.textContent = `${margin}%`;
    }
    if (ref.moodChip) {
      ref.moodChip.className = `vis-chip pricing-mood-chip ${mood.cls}`;
      ref.moodChip.textContent = mood.txt;
    }
    if (ref.hppText) {
      ref.hppText.innerHTML = `Modal Bahan ${formatRp(hppIn)} <span style="opacity:0.7;">(Bungkus ${formatRp(hppOut)})</span>`;
    }
    if (ref.splitHpp) ref.splitHpp.style.width = `${hppPct}%`;
    if (ref.splitProfit) ref.splitProfit.style.width = `${profitPct}%`;
    if (ref.splitHppLbl) ref.splitHppLbl.textContent = `Modal Bahan ${hppPct}%`;
    if (ref.splitCmLbl) ref.splitCmLbl.textContent = `Laba +${formatRp(cmRp)} / porsi`;
    if (ref.priceVal) ref.priceVal.textContent = formatRp(price);
  }

  // Initial sync
  syncBepHero();
  for (const m of activeMenus) syncMenuCard(m);

  // Micro-click handlers: ONLY update clicked menu card + BEP hero + sidebar BEP (ZERO innerHTML wipe!)
  mainCol.querySelectorAll('.price-dec').forEach((b) => {
    b.onclick = () => {
      const m = MENUS.find((x) => x.id === b.dataset.menu);
      if (!m) return;
      state.menuPrices[m.id] = Math.max(m.minPrice, state.menuPrices[m.id] - PREP_BALANCE.pricing.priceStep);
      sfx.click();
      syncMenuCard(m);
      syncBepHero();
      refreshChrome(`Harga ${m.name} diturunkan`);
    };
  });

  mainCol.querySelectorAll('.price-inc').forEach((b) => {
    b.onclick = () => {
      const m = MENUS.find((x) => x.id === b.dataset.menu);
      if (!m) return;
      state.menuPrices[m.id] = Math.min(m.maxPrice, state.menuPrices[m.id] + PREP_BALANCE.pricing.priceStep);
      sfx.click();
      syncMenuCard(m);
      syncBepHero();
      refreshChrome(`Harga ${m.name} dinaikkan`);
    };
  });
}
