// KOHPITIAM — Prep Tab 4: Interior & Alat Dapur (Partial DOM Updates + Persistent Floorplan Canvas)

import { PREP_BALANCE } from '../../config/balanceConfig.js';
import { FURNITURE_CATALOG } from '../../data/gameData.js';
import {
  canPlaceFurniture,
  formatRp,
  recordCashTransaction
} from '../../engine/state.js';
import { canvasToGrid } from '../../config/layoutConfig.js';
import { renderKopitiamScene } from '../../render/kopitiamCanvas.js';
import { getFurniturePreviewUrl } from '../../render/pixelArtAtlas.js';
import { sfx } from '../../engine/audio.js';

export function renderInteriorBuilderTab(mainCol, ctx) {
  const { state, callbacks, uiState, refreshChrome } = ctx;
  if (!state.installedUpgrades) state.installedUpgrades = {};
  const floorItems = FURNITURE_CATALOG.filter((f) => f.placement !== 'auto');
  const autoItems = FURNITURE_CATALOG.filter((f) => f.placement === 'auto');

  const getOwnedEntries = () =>
    Object.entries(state.furnitureInventory || {}).filter(([id, count]) => {
      const def = FURNITURE_CATALOG.find((f) => f.id === id);
      return count > 0 && def && def.placement !== 'auto';
    });

  const ensureValidSelection = () => {
    const owned = getOwnedEntries();
    if (uiState.selectedFurnId && !(state.furnitureInventory[uiState.selectedFurnId] > 0)) {
      uiState.selectedFurnId = owned.length ? owned[0][0] : null;
    }
    return owned;
  };

  ensureValidSelection();

  mainCol.innerHTML = `
    <div class="panel-card">
      <h3>
        <span>📐 Tata Ruang Duduk (Pasang 1 per 1 di Lantai)</span>
        <span id="interior-mode-hint" style="font-size:12px;color:var(--text-muted);"></span>
      </h3>

      <div class="interior-toolbar" data-tour="interior-toolbar" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <div id="interior-inv-strip" class="inv-strip" style="margin-bottom:0;flex:1;"></div>
        <button id="btn-sell-inv" class="btn btn-secondary" data-tour="interior-sell-btn" style="padding:6px 10px;font-size:12px;flex-shrink:0;">
          💸 Jual Terpilih (${Math.round(PREP_BALANCE.interior.sellRefundRate * 100)}%)
        </button>
      </div>

      <div class="floorplan-wrap" data-tour="interior-floorplan">
        <canvas id="floorplan-canvas" class="floorplan-canvas" width="960" height="580"></canvas>
      </div>
      <div data-tour="interior-auto-note" style="font-size:12px;color:var(--text-muted);display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:8px;">
        <span>💡 Hanya <strong>meja, sofa &amp; dekorasi</strong> yang ditaruh di lantai duduk. <strong>Alat dapur &amp; AC langsung terpasang otomatis</strong> di dapur dan dinding.</span>
      </div>
    </div>

    <div class="panel-card" data-tour="interior-floor-catalog">
      <h3>🪑 Furnitur Ruang Duduk & Dekorasi <span class="pixel-badge">PASANG 1-PER-1 DI LANTAI</span></h3>
      <div class="furn-catalog-grid">
        ${floorItems
          .map((item) => {
            const previewUrl = getFurniturePreviewUrl(item.id);
            return `
            <div class="furn-shop-card visual-furn-card" data-floor-card="${item.id}">
              <div class="furn-art-stage">
                <img src="${previewUrl}" alt="${item.name}" class="furn-art-img" />
                <span class="furn-count-pill mono"></span>
              </div>
              <div class="furn-card-body">
                <strong class="furn-card-title">${item.name}</strong>
                <div class="furn-card-effect">${item.effect}</div>
              </div>
              <div class="furn-card-foot">
                <div class="mono" style="font-weight:700;color:var(--gold-bright);">${formatRp(item.cost)}</div>
                <button class="btn btn-gold buy-furn-btn" data-furn="${item.id}" style="padding:6px 12px;font-size:12px;">
                  + Beli 1
                </button>
              </div>
            </div>
          `;
          })
          .join('')}
      </div>
    </div>

    <div class="panel-card" style="border-color:var(--jade-glow);">
      <h3>🛠️ Alat Dapur, Dinding & Konter <span class="pixel-badge gold">PASANG OTOMATIS • TANPA MAKAN KURSI!</span></h3>
      <div class="furn-catalog-grid">
        ${autoItems
          .map((item) => {
            const previewUrl = getFurniturePreviewUrl(item.id);
            return `
            <div class="furn-shop-card visual-furn-card" data-auto-card="${item.id}">
              <div class="furn-art-stage">
                <img src="${previewUrl}" alt="${item.name}" class="furn-art-img" />
                <span class="furn-spot-pill">📍 ${item.installSpot}</span>
                <span class="furn-installed-badge" style="display:none;"></span>
              </div>
              <div class="furn-card-body">
                <strong class="furn-card-title">${item.name}</strong>
                <div class="furn-card-effect">${item.effect}</div>
              </div>
              <div class="furn-card-foot">
                <div>
                  <div class="mono" style="font-weight:700;color:var(--gold-bright);">${formatRp(item.cost)}</div>
                  <div style="font-size:12px;color:var(--text-muted);">⚡ Listrik ${formatRp(item.dailyUpkeep)} / hari</div>
                </div>
                <button class="btn btn-primary buy-auto-btn" data-furn="${item.id}" style="padding:6px 12px;font-size:12px;"></button>
              </div>
            </div>
          `;
          })
          .join('')}
      </div>
    </div>
  `;

  const modeHintEl = mainCol.querySelector('#interior-mode-hint');
  const invStripEl = mainCol.querySelector('#interior-inv-strip');
  const sellBtn = mainCol.querySelector('#btn-sell-inv');
  const canvas = mainCol.querySelector('#floorplan-canvas');
  const canvasCtx = canvas.getContext('2d');

  // Cache card DOM refs for O(1) partial updates
  const floorRefs = new Map();
  mainCol.querySelectorAll('[data-floor-card]').forEach((card) => {
    floorRefs.set(card.dataset.floorCard, {
      countPill: card.querySelector('.furn-count-pill'),
      buyBtn: card.querySelector('.buy-furn-btn')
    });
  });

  const autoRefs = new Map();
  mainCol.querySelectorAll('[data-auto-card]').forEach((card) => {
    autoRefs.set(card.dataset.autoCard, {
      card,
      badge: card.querySelector('.furn-installed-badge'),
      buyBtn: card.querySelector('.buy-auto-btn')
    });
  });

  const drawEditor = () => {
    renderKopitiamScene(canvasCtx, state, null, 0, null, {
      hoverCell: uiState.hoverCell,
      selectedItemId: uiState.selectedFurnId
    });
  };

  function syncModeAndPillsSelection() {
    if (modeHintEl) {
      modeHintEl.textContent = uiState.selectedFurnId
        ? '🟢 Klik petak kosong di lantai!'
        : '🟡 Mode Angkat: klik furnitur di lantai';
    }
    if (sellBtn) {
      sellBtn.disabled = !uiState.selectedFurnId;
    }
    invStripEl.querySelectorAll('.inv-pill').forEach((pill) => {
      const pid = pill.dataset.inv || null;
      pill.classList.toggle('selected', pid === uiState.selectedFurnId);
    });
  }

  function rebuildInvPills() {
    const ownedEntries = ensureValidSelection();
    invStripEl.innerHTML = `
      <button class="inv-pill ${uiState.selectedFurnId === null ? 'selected' : ''}" data-inv="" data-tour="interior-pickup-btn">
        ✋ Mode Angkat / Pindah
      </button>
      ${
        ownedEntries.length > 0
          ? ownedEntries
              .map(([id, count]) => {
                const def = FURNITURE_CATALOG.find((f) => f.id === id);
                const imgUrl = getFurniturePreviewUrl(id);
                return `<button class="inv-pill ${uiState.selectedFurnId === id ? 'selected' : ''}" data-inv="${id}">
                  <img src="${imgUrl}" alt="${def.shortLabel}" class="inv-pill-img" />
                  Pasang ${def.shortLabel} (×${count})
                </button>`;
              })
              .join('')
          : `<span style="font-size:12px;color:var(--text-muted);align-self:center;">Beli meja/kursi/dekorasi di bawah untuk dipasang di lantai!</span>`
      }
    `;

    invStripEl.querySelectorAll('.inv-pill').forEach((pill) => {
      pill.onclick = () => {
        uiState.selectedFurnId = pill.dataset.inv || null;
        sfx.click();
        // Partial DOM update: toggle selected class + redraw canvas (never rebuild DOM!)
        syncModeAndPillsSelection();
        drawEditor();
      };
    });
  }

  function syncCatalogCards() {
    for (const item of floorItems) {
      const ref = floorRefs.get(item.id);
      if (!ref) continue;
      const ownedInInv = state.furnitureInventory[item.id] || 0;
      const placedCount = state.placedFurniture.filter((f) => f.itemId === item.id).length;
      if (ref.countPill) {
        ref.countPill.textContent = `${placedCount} terpasang${ownedInInv ? ` • +${ownedInInv} tas` : ''}`;
      }
      if (ref.buyBtn) {
        ref.buyBtn.disabled = state.kas < item.cost;
      }
    }

    for (const item of autoItems) {
      const ref = autoRefs.get(item.id);
      if (!ref) continue;
      const installedCount = state.installedUpgrades[item.id] || 0;
      const maxOwned = item.maxOwned || 1;
      const isMax = installedCount >= maxOwned;
      const canAfford = state.kas >= item.cost && !isMax;
      ref.card.classList.toggle('installed-card', installedCount > 0);
      if (ref.badge) {
        ref.badge.style.display = installedCount > 0 ? '' : 'none';
        ref.badge.textContent = `✅ ${installedCount}/${maxOwned}`;
      }
      if (ref.buyBtn) {
        ref.buyBtn.className = `btn ${isMax ? 'btn-secondary' : 'btn-primary'} buy-auto-btn`;
        ref.buyBtn.disabled = !canAfford;
        ref.buyBtn.textContent = isMax ? '✓ Terpasang' : '⚡ Pasang';
      }
    }
  }

  function syncInterior({ rebuildPills = true } = {}) {
    if (rebuildPills) rebuildInvPills();
    syncModeAndPillsSelection();
    syncCatalogCards();
    drawEditor();
  }

  // Sell selected inventory item
  if (sellBtn) {
    sellBtn.onclick = () => {
      const selId = uiState.selectedFurnId;
      if (!selId || !(state.furnitureInventory[selId] > 0)) return;
      const def = FURNITURE_CATALOG.find((f) => f.id === selId);
      const refund = Math.round(def.cost * PREP_BALANCE.interior.sellRefundRate);
      state.furnitureInventory[selId] -= 1;
      recordCashTransaction(state, 'furniture', refund, `Jual Furnitur: ${def.name}`);
      sfx.coin();
      callbacks.toast(`Menjual 1× ${def.name} (+${formatRp(refund)}).`, 'good');
      callbacks.updateHud();
      syncInterior({ rebuildPills: true });
      refreshChrome();
    };
  }

  // Buy 1 floor furniture piece into inventory
  mainCol.querySelectorAll('.buy-furn-btn').forEach((btn) => {
    btn.onclick = () => {
      const def = FURNITURE_CATALOG.find((f) => f.id === btn.dataset.furn);
      if (!def || state.kas < def.cost) return;
      recordCashTransaction(state, 'furniture', -def.cost, `Beli Furnitur: ${def.name}`);
      state.furnitureInventory[def.id] = (state.furnitureInventory[def.id] || 0) + 1;
      uiState.selectedFurnId = def.id;
      sfx.coin();
      callbacks.toast(`${def.name} dibeli! Klik petak lantai duduk untuk memasangnya.`, 'good');
      callbacks.updateHud();
      syncInterior({ rebuildPills: true });
      refreshChrome();
    };
  });

  // Buy & Auto-Install Kitchen / Wall / Counter Equipment
  mainCol.querySelectorAll('.buy-auto-btn').forEach((btn) => {
    btn.onclick = () => {
      const def = FURNITURE_CATALOG.find((f) => f.id === btn.dataset.furn);
      const cur = state.installedUpgrades[def?.id] || 0;
      if (!def || state.kas < def.cost || cur >= (def.maxOwned || 1)) return;
      recordCashTransaction(state, 'furniture', -def.cost, `Pasang Alat: ${def.name}`);
      state.installedUpgrades[def.id] = cur + 1;
      sfx.stamp();
      callbacks.toast(`✅ ${def.name} langsung terpasang di ${def.installSpot}!`, 'good');
      callbacks.updateHud();
      syncInterior({ rebuildPills: false });
      refreshChrome();
    };
  });

  // Interactive Floorplan Canvas handlers (persistent across all micro-clicks!)
  const getCellFromEvent = (e) => {
    const r = canvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * 960;
    const my = ((e.clientY - r.top) / r.height) * 580;
    return canvasToGrid(mx, my);
  };

  canvas.onpointermove = (e) => {
    const cell = getCellFromEvent(e);
    if (cell?.col !== uiState.hoverCell?.col || cell?.row !== uiState.hoverCell?.row) {
      uiState.hoverCell = cell;
      drawEditor();
    }
  };

  canvas.onpointerleave = () => {
    uiState.hoverCell = null;
    drawEditor();
  };

  canvas.onpointerdown = (e) => {
    const cell = getCellFromEvent(e);
    if (!cell) return;

    if (uiState.selectedFurnId && state.furnitureInventory[uiState.selectedFurnId] > 0) {
      if (canPlaceFurniture(state, cell.col, cell.row)) {
        state.placedFurniture.push({
          uid: `f_${state.nextFurnUid++}`,
          itemId: uiState.selectedFurnId,
          col: cell.col,
          row: cell.row
        });
        state.furnitureInventory[uiState.selectedFurnId] -= 1;
        sfx.stamp();
        callbacks.updateHud();
        syncInterior({ rebuildPills: true });
        refreshChrome();
      } else {
        sfx.error();
        callbacks.toast('Petak itu sudah terisi! Pilih petak kosong berwarna hijau.', 'bad');
      }
    } else {
      // Pick up existing placed furniture back to inventory
      const idx = state.placedFurniture.findIndex((f) => f.col === cell.col && f.row === cell.row);
      if (idx >= 0) {
        const [removed] = state.placedFurniture.splice(idx, 1);
        state.furnitureInventory[removed.itemId] = (state.furnitureInventory[removed.itemId] || 0) + 1;
        uiState.selectedFurnId = removed.itemId;
        sfx.click();
        callbacks.toast('Furnitur diangkat ke inventaris! Klik petak lain untuk memindahkannya.', 'info');
        syncInterior({ rebuildPills: true });
        refreshChrome();
      }
    }
  };

  syncInterior({ rebuildPills: true });
}
