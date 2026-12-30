// KOHPITIAM — Prep Tab 3: Pasar Bahan Mentah (Partial DOM Updates — Zero Scroll / Input Focus Loss)

import { INGREDIENTS } from '../../data/gameData.js';
import {
  calculateStockForecast,
  formatRp,
  getBondEffects,
  getIngredientUnitCost,
  recordCashTransaction
} from '../../engine/state.js';
import { getIngredientIconUrl } from '../../render/pixelArtAtlas.js';
import { sfx } from '../../engine/audio.js';
import { renderBaTerm } from '../baGlossary.js';

function renderSparkline(history) {
  if (!history || history.length < 2) {
    return `<svg width="86" height="26" viewBox="0 0 86 26"><line x1="4" y1="13" x2="82" y2="13" stroke="#9eb3a8" stroke-width="2" stroke-dasharray="3 3"/></svg>`;
  }
  const min = Math.min(...history);
  const max = Math.max(...history);
  const span = Math.max(100, max - min);
  const pts = history
    .map((val, i) => {
      const x = 4 + (i / (history.length - 1)) * 78;
      const y = 22 - ((val - min) / span) * 18;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const last = history[history.length - 1];
  const prev = history[history.length - 2];
  const col = last > prev ? '#ff8585' : last < prev ? '#7be3b3' : '#ffd166';
  return `<svg width="86" height="26" viewBox="0 0 86 26"><polyline fill="none" stroke="${col}" stroke-width="2" points="${pts}"/></svg>`;
}

export function renderSupplyMarketTab(mainCol, ctx) {
  const { state, callbacks, uiState, refreshChrome } = ctx;
  const { buyQuantities } = uiState;
  const forecast = calculateStockForecast(state);
  const bondFx = getBondEffects(state);
  const cheapDeals = INGREDIENTS.filter((ing) => getIngredientUnitCost(state, ing.id) <= ing.baseUnitPrice * 0.94);
  const priceyDeals = INGREDIENTS.filter((ing) => getIngredientUnitCost(state, ing.id) >= ing.baseUnitPrice * 1.12);

  mainCol.innerHTML = `
    <div class="panel-card">
      <h3>
        <span>📈 Bursa Bahan Mentah Harian & Mingguan</span>
        <button id="btn-auto-gap" class="btn btn-gold" data-tour="market-auto-gap" style="padding:6px 12px;font-size:12px;">⚡ Isi Kekurangan Sesuai Forecast</button>
      </h3>
      <div class="market-ticker" data-tour="market-news">
        <span>📰 <strong>Berita Pasar Hari ${state.day}:</strong> ${state.marketNews}</span>
        <span style="font-size:12px;color:var(--text-muted);">
          ${bondFx.ingredientCostDiscount > 0 ? `<strong class="text-good">❤️ Diskon Pemasok Pak Hok -${Math.round(bondFx.ingredientCostDiscount * 100)}% aktif!</strong> • ` : ''}Stok mengikuti ${renderBaTerm('fifo', 'FIFO')} &amp; memengaruhi ${renderBaTerm('hpp_live', 'HPP Live')}.
        </span>
      </div>
      ${
        bondFx.hasMarketIntel
          ? `<div style="margin-bottom:10px;padding:7px 10px;border-radius:8px;background:rgba(78,168,222,0.12);border:1px solid rgba(78,168,222,0.35);font-size:12px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
              <span>🕵️ <strong>Intel Pasar Bryan (❤️ Aktif):</strong> ${
                cheapDeals.length > 0
                  ? `Peluang borong murah → <strong class="text-good">${cheapDeals.map((i) => i.name.split(' ')[0]).join(', ')}</strong>`
                  : 'Harga bahan stabil di kisaran normal hari ini.'
              }</span>
              ${priceyDeals.length > 0 ? `<span style="color:#ff9c9c;">⚠️ Tahan stok: ${priceyDeals.map((i) => i.name.split(' ')[0]).join(', ')}</span>` : ''}
            </div>`
          : ''
      }

      ${INGREDIENTS.map((ing, idx) => {
        const unitCost = getIngredientUnitCost(state, ing.id);
        const prevCost = state.marketPrevPrices?.[ing.id] || ing.baseUnitPrice;
        const pctDiff = Math.round(((unitCost - prevCost) / Math.max(1, prevCost)) * 100);
        const diffCls = pctDiff > 0 ? 'up' : pctDiff < 0 ? 'down' : 'flat';
        const diffLabel = pctDiff > 0 ? `▲ +${pctDiff}%` : pctDiff < 0 ? `▼ ${pctDiff}%` : '• 0%';

        const stockQty = state.stock[ing.id] || 0;
        const needQty = forecast.needed[ing.id] || 15;
        const gap = Math.max(0, needQty - stockQty);
        const curQty = buyQuantities[ing.id] || 10;
        const totalBuyCost = curQty * unitCost;
        const ingImg = getIngredientIconUrl(ing.id);
        const stockFillPct = Math.min(100, Math.round((stockQty / Math.max(1, needQty)) * 100));
        const isFirst = idx === 0;

        return `
          <div class="commodity-card visual-commodity-card" data-ing-card="${ing.id}">
            <div class="art-thumb-box" ${isFirst ? 'data-tour="market-stock-badge"' : ''}>
              <img src="${ingImg}" alt="${ing.name}" class="art-thumb-img" />
              <span class="art-thumb-qty mono ${stockQty < needQty * 0.6 ? 'low' : 'ok'}">${stockQty}</span>
            </div>

            <div class="commodity-info-col" ${isFirst ? 'data-tour="market-stock-status"' : ''}>
              <div class="supply-name">
                ${ing.name}
                <span class="price-delta ${diffCls}">${diffLabel}</span>
              </div>
              <div class="supply-sub" style="margin-top:3px;">
                <strong class="mono text-warn">${formatRp(unitCost)}</strong>/${ing.unit}
                <span style="opacity:0.7;">(Normal ${formatRp(ing.baseUnitPrice)})</span>
              </div>
              <div class="mini-stock-bar-wrap">
                <div class="mini-stock-bar-track">
                  <div class="mini-stock-bar-fill ${stockQty < needQty * 0.6 ? 'low' : 'ok'}" style="width:${stockFillPct}%"></div>
                </div>
                <span class="supply-gap-label mono" style="font-size:12px;color:${gap > 0 ? 'var(--gold-bright)' : 'var(--jade-glow)'};">
                  ${gap > 0 ? `Kurang ${gap}` : 'Cukup ✓'} (~${needQty})
                </span>
              </div>
            </div>

            <div style="text-align:center;" ${isFirst ? 'data-tour="market-trend"' : ''}>
              <div style="font-size:12px;color:var(--text-muted);margin-bottom:2px;">TREN</div>
              ${renderSparkline(state.marketHistory?.[ing.id])}
            </div>

            <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;" ${isFirst ? 'data-tour="market-buy-controls"' : ''}>
              <div style="display:flex;align-items:center;gap:4px;">
                <button class="qty-btn q-adj" data-ing="${ing.id}" data-delta="-5">-5</button>
                <input type="number" min="1" max="200" class="qty-input" data-ing="${ing.id}" value="${curQty}" />
                <button class="qty-btn q-adj" data-ing="${ing.id}" data-delta="5">+5</button>
                <button class="qty-btn q-adj" data-ing="${ing.id}" data-delta="20">+20</button>
              </div>
              <button class="btn btn-primary buy-raw-btn" data-ing="${ing.id}" style="padding:6px 12px;font-size:12px;width:100%;" ${state.kas < totalBuyCost ? 'disabled' : ''}>
                Beli ${curQty} (${formatRp(totalBuyCost)})
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  // Cache per-ingredient DOM references for true O(1) partial updates without ever touching innerHTML
  const rowRefs = new Map();
  mainCol.querySelectorAll('[data-ing-card]').forEach((card) => {
    const id = card.dataset.ingCard;
    rowRefs.set(id, {
      stockBadge: card.querySelector('.art-thumb-qty'),
      fillBar: card.querySelector('.mini-stock-bar-fill'),
      gapLabel: card.querySelector('.supply-gap-label'),
      qtyInput: card.querySelector('.qty-input'),
      buyBtn: card.querySelector('.buy-raw-btn')
    });
  });

  function syncRow(id, { syncInput = true, latestForecast = null } = {}) {
    const ref = rowRefs.get(id);
    if (!ref) return;
    const fc = latestForecast || calculateStockForecast(state);
    const unitCost = getIngredientUnitCost(state, id);
    const stockQty = state.stock[id] || 0;
    const needQty = fc.needed[id] || 15;
    const gap = Math.max(0, Math.round((needQty - stockQty) * 100) / 100);
    const curQty = buyQuantities[id] || 10;
    const totalBuyCost = curQty * unitCost;
    const isLow = stockQty < needQty * 0.6;
    const stockFillPct = Math.min(100, Math.round((stockQty / Math.max(1, needQty)) * 100));

    if (ref.stockBadge) {
      ref.stockBadge.textContent = String(stockQty);
      ref.stockBadge.classList.toggle('low', isLow);
      ref.stockBadge.classList.toggle('ok', !isLow);
    }
    if (ref.fillBar) {
      ref.fillBar.style.width = `${stockFillPct}%`;
      ref.fillBar.classList.toggle('low', isLow);
      ref.fillBar.classList.toggle('ok', !isLow);
    }
    if (ref.gapLabel) {
      ref.gapLabel.style.color = gap > 0 ? 'var(--gold-bright)' : 'var(--jade-glow)';
      ref.gapLabel.textContent = `${gap > 0 ? `Kurang ${gap}` : 'Cukup ✓'} (~${needQty})`;
    }
    if (syncInput && ref.qtyInput) {
      ref.qtyInput.value = String(curQty);
    }
    if (ref.buyBtn) {
      ref.buyBtn.disabled = state.kas < totalBuyCost;
      ref.buyBtn.textContent = `Beli ${curQty} (${formatRp(totalBuyCost)})`;
    }
  }

  function syncAllRows({ syncInput = false } = {}) {
    const fc = calculateStockForecast(state);
    for (const ing of INGREDIENTS) {
      syncRow(ing.id, { syncInput, latestForecast: fc });
    }
  }

  mainCol.querySelector('#btn-auto-gap').onclick = () => {
    const fc = calculateStockForecast(state);
    let spent = 0;
    for (const ing of INGREDIENTS) {
      const gap = Math.ceil(Math.max(0, (fc.needed[ing.id] || 15) - (state.stock[ing.id] || 0)));
      if (gap <= 0) continue;
      const unitCost = getIngredientUnitCost(state, ing.id);
      const affordable = Math.min(gap, Math.floor(state.kas / unitCost));
      if (affordable > 0) {
        const itemCost = affordable * unitCost;
        recordCashTransaction(state, 'restock', -itemCost, `Restok Otomatis: ${ing.name} ×${affordable}`);
        state.stock[ing.id] = Math.round(((state.stock[ing.id] || 0) + affordable) * 100) / 100;
        spent += itemCost;
      }
    }
    if (spent > 0) {
      sfx.coin();
      callbacks.toast(`Restok otomatis sesuai forecast demand: ${formatRp(spent)}`, 'good');
      callbacks.updateHud();
      syncAllRows({ syncInput: false });
      refreshChrome('Restok Otomatis Sesuai Forecast');
    } else {
      callbacks.toast('Stok sudah memenuhi forecast hari ini (atau kas terbatas).', 'warn');
    }
  };

  mainCol.querySelectorAll('.q-adj').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.ing;
      const delta = Number(btn.dataset.delta);
      buyQuantities[id] = Math.max(1, Math.min(200, (buyQuantities[id] || 10) + delta));
      sfx.click();
      syncRow(id, { syncInput: true });
    };
  });

  mainCol.querySelectorAll('.qty-input').forEach((inp) => {
    inp.oninput = () => {
      const id = inp.dataset.ing;
      const parsed = parseInt(inp.value, 10);
      if (!Number.isNaN(parsed)) {
        buyQuantities[id] = Math.max(1, Math.min(200, parsed));
        syncRow(id, { syncInput: false });
      }
    };
    inp.onchange = () => {
      const id = inp.dataset.ing;
      buyQuantities[id] = Math.max(1, Math.min(200, parseInt(inp.value, 10) || 1));
      syncRow(id, { syncInput: true });
    };
  });

  mainCol.querySelectorAll('.buy-raw-btn').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.ing;
      const ing = INGREDIENTS.find((x) => x.id === id);
      const qty = buyQuantities[id] || 10;
      const cost = qty * getIngredientUnitCost(state, id);
      if (state.kas >= cost) {
        recordCashTransaction(state, 'restock', -cost, `Belanja Bahan: ${ing?.name || id} ×${qty}`);
        state.stock[id] = Math.round(((state.stock[id] || 0) + qty) * 100) / 100;
        sfx.coin();
        callbacks.updateHud();
        syncAllRows({ syncInput: false });
        refreshChrome(`Belanja ${ing?.name || id} ×${qty}`);
      }
    };
  });
}
