// KOHPITIAM — Prep Tab 6: Peta Kota, Cabang, Bank & R&D Menu (Partial DOM Updates + Persistent City Map)

import { BANK_LOAN_BALANCE } from '../../config/balanceConfig.js';
import { BRANCH_CATALOG, LOAN_PRODUCTS, MENUS, SUPPLIER_TIERS } from '../../data/gameData.js';
import {
  ensureBankLoansMigrated,
  formatRp,
  getBondEffects,
  getBranchDailyProjection,
  getDailyBankInterest,
  getEmployeeRoleSpec,
  getLoanCreditLimit,
  getTotalBankDebt,
  recordCashTransaction,
  repayBankLoan,
  takeBankLoan
} from '../../engine/state.js';
import { MAP_LOCATIONS, mountCityMap } from '../../render/cityMapCanvas.js';
import { getMenuIconUrl, renderPixelIconHtml } from '../../render/pixelArtAtlas.js';
import { sfx } from '../../engine/audio.js';
import { renderBaTerm } from '../baGlossary.js';

export function renderEmpireTab(mainCol, ctx) {
  const { state, callbacks, uiState, refreshChrome } = ctx;
  const rdMenus = MENUS.filter((m) => m.rdCost);

  mainCol.innerHTML = `
    <div class="panel-card" data-tour="empire-map-panel" style="border-color:var(--border-gold);">
      <h3 id="empire-branch-title"></h3>
      <div class="city-map-layout">
        <div>
          <canvas id="city-map-canvas" class="city-map-canvas" width="820" height="390"></canvas>
        </div>
        <div id="empire-branch-detail"></div>
      </div>
    </div>

    <div class="panel-card" id="empire-bank-section" data-tour="empire-bank-section"></div>

    <div class="panel-card" data-tour="empire-rd-supplier">
      <h3>🧪 R&D Resep Menu Spesial & Tier Kualitas Supplier</h3>
      <div style="margin-bottom:12px;">
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;font-weight:700;">PILIH TIER KUALITAS SUPPLIER BAHAN BAKU:</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
          ${SUPPLIER_TIERS.map((tier) => {
            const isSel = (state.supplierTier || 'standar') === tier.id;
            return `
            <button class="ba-option-btn tier-btn ${isSel ? 'selected' : ''}" data-tier="${tier.id}" style="padding:10px;">
              <div class="ba-option-title" style="font-size:13px;">${tier.name}</div>
              <div class="ba-option-desc" style="font-size:12px;margin-bottom:0;">${tier.desc}</div>
              <div class="decision-card-foot" style="padding-top:5px;">
                <span class="decision-card-cta">${isSel ? '✓ DIPILIH' : 'PILIH INI'}</span>
              </div>
            </button>`;
          }).join('')}
        </div>
      </div>

      <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;font-weight:700;">RISET MENU SIGNATURE BARU (MARGIN PREMIUM):</div>
      <div class="empire-grid">
        ${rdMenus
          .map((m) => `
            <div class="branch-card" data-rd-card="${m.id}">
              <div style="display:flex;align-items:center;gap:10px;">
                <img src="${getMenuIconUrl(m.id)}" alt="${m.name}" style="width:52px;height:52px;object-fit:contain;flex-shrink:0;" />
                <div>
                  <strong style="color:var(--gold-bright);font-size:14px;">${m.name}</strong>
                  <p style="font-size:12px;color:var(--text-muted);margin-top:2px;">${m.desc}</p>
                  <div class="mono text-good" style="font-size:12px;margin-top:3px;">Harga Dasar: ${formatRp(m.basePrice)}</div>
                </div>
              </div>
              <button class="btn btn-primary rd-menu-btn" data-menu="${m.id}" style="padding:7px;font-size:12px;"></button>
            </div>`)
          .join('')}
      </div>
    </div>
  `;

  const branchTitleEl = mainCol.querySelector('#empire-branch-title');
  const branchDetailEl = mainCol.querySelector('#empire-branch-detail');
  const bankSectionEl = mainCol.querySelector('#empire-bank-section');

  function syncRdCards() {
    for (const m of rdMenus) {
      const card = mainCol.querySelector(`[data-rd-card="${m.id}"]`);
      if (!card) continue;
      const unlocked = Boolean(state.enabledMenus[m.id]);
      card.classList.toggle('owned', unlocked);
      const btn = card.querySelector('.rd-menu-btn');
      if (btn) {
        btn.className = `btn ${unlocked ? 'btn-secondary' : 'btn-primary'} rd-menu-btn`;
        btn.disabled = unlocked || state.kas < m.rdCost;
        btn.textContent = unlocked ? '✅ Sudah Dirilis' : `🧪 Riset Resep (${formatRp(m.rdCost)})`;
      }
    }
  }

  function renderBranchDetail() {
    if (branchTitleEl) {
      branchTitleEl.textContent = `🗺️ Peta Kota Nusantara & Ekspansi Cabang (${1 + (state.branches?.length || 0)} / 4 Lokasi Aktif)`;
    }
    const selLoc = MAP_LOCATIONS.find((l) => l.id === uiState.selectedMapId) || MAP_LOCATIONS[1];
    const selBranchDef = BRANCH_CATALOG.find((b) => b.id === selLoc.id);
    const ownedRec = (state.branches || []).find((x) => x.id === selLoc.id);
    const proj = selBranchDef ? getBranchDailyProjection(state, ownedRec || { id: selBranchDef.id }) : null;
    const estNetLive = proj ? proj.net : 0;
    const roiDays = selBranchDef && estNetLive > 0 ? Math.ceil(selBranchDef.openCost / estNetLive) : 0;
    const netSign = estNetLive >= 0 ? '+' : '';
    const netCls = estNetLive >= 0 ? 'text-good' : 'text-danger';
    const weatherPct = proj ? Math.round((proj.weatherMult - 1) * 100) : 0;
    const weatherTag = weatherPct === 0 ? 'Normal' : `${weatherPct > 0 ? '+' : ''}${weatherPct}%`;

    branchDetailEl.className = `branch-card ${selLoc.isMain || ownedRec ? 'owned' : ''}`;
    branchDetailEl.style.minHeight = '100%';
    branchDetailEl.innerHTML = `
      <div>
        <span class="pixel-badge ${selLoc.isMain || ownedRec ? 'gold' : ''}">${selLoc.district}</span>
        <h4 style="margin:8px 0 4px;font-size:16px;color:var(--gold-bright);display:flex;align-items:center;gap:6px;">${renderPixelIconHtml(selLoc.icon, selLoc.name, 18)} <span>${selLoc.name}</span></h4>
        <div style="font-size:12px;color:var(--jade-glow);margin-bottom:8px;">👥 ${selLoc.demographics}</div>
        ${
          selLoc.isMain
            ? `<p style="font-size:12px;color:var(--text-muted);line-height:1.5;">Ini adalah kedai utama warisan Pak Hok (Cabang 1) yang kamu kelola langsung setiap hari! Klik pin lokasi lain di peta untuk menganalisa ekspansi cabang baru.</p>`
            : `<p style="font-size:12px;color:var(--text-muted);line-height:1.5;margin-bottom:10px;">${selBranchDef.desc}</p>`
        }
      </div>

      ${
        selLoc.isMain
          ? `<div style="background:rgba(15,22,19,0.65);border-radius:8px;padding:10px;font-size:12px;">
              <div style="display:flex;justify-content:space-between;"><span>Status:</span><strong class="text-good">Outlet Utama Aktif ✅</strong></div>
              <div style="display:flex;justify-content:space-between;margin-top:4px;"><span>Total Cabang Ekspansi:</span><strong class="mono text-warn">${state.branches?.length || 0} Cabang</strong></div>
            </div>`
          : ownedRec
            ? `<div style="background:rgba(15,22,19,0.65);border-radius:8px;padding:10px;font-size:12px;display:flex;flex-direction:column;gap:3px;">
                <div style="display:flex;justify-content:space-between;"><span>Efisiensi &amp; Cuaca:</span><strong class="text-good">${proj.efficiencyPct}% (${proj.weatherName} ${weatherTag})</strong></div>
                <div style="display:flex;justify-content:space-between;"><span>Kecocokan Peran:</span><strong style="color:#ffd166;">${proj.roleFitLabel}</strong></div>
                <div style="display:flex;justify-content:space-between;"><span>Omzet • HPP Riil (${proj.cogsRatioPct}%):</span><strong class="mono">${formatRp(proj.rev)}</strong></div>
                <div style="display:flex;justify-content:space-between;"><span>Indeks Harga Menu:</span><strong class="mono">${proj.priceIndexPct}% (Vol ×${proj.demandMult.toFixed(2)})</strong></div>
                <div style="display:flex;justify-content:space-between;"><span>Laba Bersih / Hari:</span><strong class="mono ${netCls}">${netSign}${formatRp(proj.net)}</strong></div>
                <div style="display:flex;justify-content:space-between;"><span>Sewa Mingguan:</span><strong class="mono text-warn">${formatRp(selBranchDef.weeklyRent)}</strong></div>
                <label style="display:block;margin-top:6px;font-size:12px;color:var(--text-muted);">Manajer Cabang (Ideal: ${proj.preferredRolesLabel}):</label>
                <select class="branch-select assign-mgr-select" data-branch="${selBranchDef.id}">
                  <option value="">-- Autopilot (65%) --</option>
                  ${(state.employees || [])
                    .map((emp) => {
                      const selected = emp.assignedBranch === selBranchDef.id ? 'selected' : '';
                      const busyOther = emp.assignedBranch && emp.assignedBranch !== selBranchDef.id ? ' (di cabang lain)' : '';
                      const rId = getEmployeeRoleSpec(emp).id;
                      const fitTag = selBranchDef.preferredRoles?.includes(rId)
                        ? ' ⭐ Ideal'
                        : selBranchDef.secondaryRoles?.includes(rId)
                          ? ' ✔ Cocok'
                          : '';
                      return `<option value="${emp.id}" ${selected}>${emp.name} (${emp.role})${fitTag}${busyOther}</option>`;
                    })
                    .join('')}
                </select>
              </div>`
            : `<div style="background:rgba(15,22,19,0.65);border-radius:8px;padding:10px;font-size:12px;">
                <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Biaya Buka &amp; Sewa Awal:</span><strong class="mono text-warn">${formatRp(selBranchDef.openCost)}</strong></div>
                <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Sewa Mingguan:</span><strong class="mono">${formatRp(selBranchDef.weeklyRent)}/mgg</strong></div>
                <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Peran Ideal Manajer:</span><strong style="color:#ffd166;">${proj.preferredRolesLabel}</strong></div>
                <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>HPP Riil • Cuaca (${weatherTag}):</span><strong class="mono">${proj.cogsRatioPct}% HPP</strong></div>
                <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Est. Laba Autopilot:</span><strong class="mono ${netCls}">${netSign}${formatRp(estNetLive)}/hari</strong></div>
                <div style="display:flex;justify-content:space-between;margin-bottom:10px;"><span>Estimasi ROI (Balik Modal):</span><strong class="mono">${roiDays > 0 ? `~${roiDays} hari` : 'Margin negatif'}</strong></div>
                <button class="btn btn-gold open-branch-btn" data-branch="${selBranchDef.id}" style="width:100%;padding:9px;font-size:13px;" ${state.kas < selBranchDef.openCost ? 'disabled' : ''}>
                  🏢 Buka Cabang Ini (${formatRp(selBranchDef.openCost)})
                </button>
              </div>`
      }
    `;

    // Bind Open Branch
    const openBranchBtn = branchDetailEl.querySelector('.open-branch-btn');
    if (openBranchBtn) {
      openBranchBtn.onclick = () => {
        const br = BRANCH_CATALOG.find((x) => x.id === openBranchBtn.dataset.branch);
        if (!br || state.kas < br.openCost) return;
        recordCashTransaction(state, 'branch_capex', -br.openCost, `Buka Cabang: ${br.name}`);
        if (!state.branches) state.branches = [];
        state.branches.push({ id: br.id, openedDay: state.day });
        state.data += 1;
        sfx.win();
        callbacks.toast(`🎉 ${br.name} RESMI DIBUKA! Tugaskan Manajer Cabang untuk profit maksimal!`, 'good');
        callbacks.updateHud();
        renderBranchDetail();
        renderBankSection();
        syncRdCards();
        refreshChrome();
      };
    }

    // Bind Assign Branch Manager
    const assignSel = branchDetailEl.querySelector('.assign-mgr-select');
    if (assignSel) {
      assignSel.onchange = () => {
        const branchId = assignSel.dataset.branch;
        const empId = assignSel.value;
        for (const emp of state.employees || []) {
          if (emp.assignedBranch === branchId) emp.assignedBranch = null;
        }
        if (empId) {
          const target = state.employees.find((e) => e.id === empId);
          if (target) target.assignedBranch = branchId;
        }
        sfx.click();
        callbacks.toast('Penugasan Manajer Cabang diperbarui!', 'good');
        renderBranchDetail();
        refreshChrome();
      };
    }
  }

  function renderBankSection() {
    const activeLoans = ensureBankLoansMigrated(state);
    const totalDebt = getTotalBankDebt(state);
    const creditLimit = getLoanCreditLimit(state);
    const remainingLimit = Math.max(0, creditLimit - totalDebt);
    const totalDailyInterest = getDailyBankInterest(state);
    const partialRepayAmt = BANK_LOAN_BALANCE.partialRepayStep;
    const bondFx = getBondEffects(state);

    bankSectionEl.innerHTML = `
      <h3>
        <span>🏦 Bank & Pinjaman Modal Usaha (Leverage)</span>
        <span class="mono ${totalDebt > 0 ? 'text-danger' : 'text-good'}" style="font-size:13px;">
          Utang: ${formatRp(totalDebt)} / Plafon ${formatRp(creditLimit)} ${totalDebt > 0 ? `(Bunga ${formatRp(totalDailyInterest)}/hr)` : ''}
        </span>
      </h3>
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">
        Sisa Plafon Kredit: <strong class="mono text-warn">${formatRp(remainingLimit)}</strong> • Setiap pinjaman mengunci bunga per kontrak &amp; diperhitungkan pada ${renderBaTerm('solvabilitas', 'Solvabilitas (Kas Bersih)')} evaluasi Hari 7.${
          bondFx.loanInterestDiscount > 0
            ? ` <strong class="text-good">❤️ Bond Bu Ratna Aktif: Plafon +${formatRp(bondFx.loanCreditLimitBonus)} &amp; Diskon Bunga -${Math.round(bondFx.loanInterestDiscount * 100)}%!</strong>`
            : ''
        }
      </div>
      ${
        activeLoans.length > 0
          ? `<div style="display:flex;flex-direction:column;gap:5px;margin-bottom:10px;padding:8px 10px;background:rgba(232,93,93,0.08);border:1px solid rgba(232,93,93,0.28);border-radius:8px;font-size:12px;">
              <strong style="color:#ff9c9c;">📋 Kontrak Pinjaman Aktif (${activeLoans.length}):</strong>
              ${activeLoans
                .map((l) => {
                  const ratePct = ((l.dailyInterestRate || 0) * 100).toFixed(1).replace('.', ',');
                  const dailyInt = Math.round(l.remaining * (l.dailyInterestRate || 0));
                  return `<div style="display:flex;justify-content:space-between;gap:8px;">
                    <span>• ${l.name} <small style="color:var(--text-muted);">(Hari ${l.takenDay} • ${ratePct}%/hr)</small></span>
                    <strong class="mono">${formatRp(l.remaining)} <small style="color:#ff9c9c;">(+${formatRp(dailyInt)}/hr)</small></strong>
                  </div>`;
                })
                .join('')}
            </div>`
          : ''
      }
      <div class="empire-grid">
        ${LOAN_PRODUCTS.map((ln) => {
          const exceedsLimit = totalDebt + ln.amount > creditLimit;
          const effRate = ln.dailyInterestRate * (1 - (bondFx.loanInterestDiscount || 0));
          const effRatePct = (effRate * 100).toFixed(1).replace('.', ',');
          return `
          <div class="branch-card">
            <div>
              <strong style="color:var(--gold-bright);font-size:14px;">🏦 ${ln.name}</strong>
              <p style="font-size:12px;color:var(--text-muted);margin-top:4px;">${ln.desc}${
                bondFx.loanInterestDiscount > 0 ? ` <strong class="text-good">(Bunga Negosiasi: ${effRatePct}%/hr)</strong>` : ''
              }</p>
            </div>
            <button class="btn ${exceedsLimit ? 'btn-secondary' : 'btn-primary'} take-loan-btn" data-loan="${ln.id}" style="padding:7px;font-size:12px;" ${exceedsLimit ? 'disabled' : ''}>
              ${exceedsLimit ? '🔒 Melebihi Plafon' : `+ Cairkan ${formatRp(ln.amount)}`}
            </button>
          </div>`;
        }).join('')}
      </div>
      ${
        totalDebt > 0
          ? `<div style="display:flex;gap:8px;margin-top:10px;">
              <button id="btn-repay-500" class="btn btn-secondary" ${state.kas < Math.min(partialRepayAmt, totalDebt) ? 'disabled' : ''}>💸 Cicil ${formatRp(Math.min(partialRepayAmt, totalDebt))}</button>
              <button id="btn-repay-all" class="btn btn-gold" ${state.kas < totalDebt ? 'disabled' : ''}>✅ Lunasi Semua (${formatRp(totalDebt)})</button>
            </div>`
          : ''
      }
    `;

    bankSectionEl.querySelectorAll('.take-loan-btn').forEach((btn) => {
      btn.onclick = () => {
        const ln = LOAN_PRODUCTS.find((x) => x.id === btn.dataset.loan);
        if (!ln) return;
        const res = takeBankLoan(state, ln);
        if (!res.ok) {
          sfx.error();
          callbacks.toast(`Plafon kredit tidak cukup! Sisa plafon ${formatRp(res.remainingLimit)} (maks ${formatRp(res.creditLimit)}).`, 'bad');
          return;
        }
        sfx.coin();
        callbacks.toast(`Pinjaman ${ln.name} cair (+${formatRp(ln.amount)})! Bunga terkunci per kontrak & masuk BEP.`, 'warn');
        callbacks.updateHud();
        renderBankSection();
        renderBranchDetail();
        syncRdCards();
        refreshChrome();
      };
    });

    const repay500 = bankSectionEl.querySelector('#btn-repay-500');
    if (repay500) {
      repay500.onclick = () => {
        const res = repayBankLoan(state, BANK_LOAN_BALANCE.partialRepayStep);
        if (res.ok) {
          sfx.coin();
          callbacks.toast(`Cicilan utang dibayar ${formatRp(res.paid)}! Sisa utang ${formatRp(res.remainingDebt)}.`, 'good');
          callbacks.updateHud();
          renderBankSection();
          renderBranchDetail();
          syncRdCards();
          refreshChrome();
        }
      };
    }

    const repayAll = bankSectionEl.querySelector('#btn-repay-all');
    if (repayAll) {
      repayAll.onclick = () => {
        const res = repayBankLoan(state, getTotalBankDebt(state));
        if (res.ok) {
          sfx.win();
          callbacks.toast('Seluruh utang modal usaha LUNAS!', 'good');
          callbacks.updateHud();
          renderBankSection();
          renderBranchDetail();
          syncRdCards();
          refreshChrome();
        }
      };
    }
  }

  // Mount Living Interactive City Map ONCE — clicking pins only updates #empire-branch-detail!
  uiState.cleanupCityMap = mountCityMap(
    mainCol.querySelector('#city-map-canvas'),
    state,
    uiState.selectedMapId,
    (locId) => {
      uiState.selectedMapId = locId;
      sfx.click();
      renderBranchDetail();
    }
  );

  // Bind Supplier Quality Tier (partial in-place class toggle!)
  const tierBtns = [...mainCol.querySelectorAll('.tier-btn')];
  tierBtns.forEach((btn) => {
    btn.onclick = () => {
      state.supplierTier = btn.dataset.tier;
      sfx.click();
      tierBtns.forEach((b) => {
        const isSel = b.dataset.tier === state.supplierTier;
        b.classList.toggle('selected', isSel);
        const cta = b.querySelector('.decision-card-cta');
        if (cta) cta.textContent = isSel ? '✓ DIPILIH' : 'PILIH INI';
      });
      callbacks.toast(`Tier Kualitas Supplier diubah ke: ${btn.querySelector('.ba-option-title').textContent}`, 'good');
      renderBranchDetail();
      refreshChrome();
    };
  });

  // Bind R&D Menu (partial card & affordability sync!)
  mainCol.querySelectorAll('.rd-menu-btn').forEach((btn) => {
    btn.onclick = () => {
      const m = MENUS.find((x) => x.id === btn.dataset.menu);
      if (!m || state.enabledMenus[m.id] || state.kas < m.rdCost) return;
      recordCashTransaction(state, 'rd', -m.rdCost, `R&D Menu: ${m.name}`);
      state.enabledMenus[m.id] = true;
      state.data += 1;
      sfx.win();
      callbacks.toast(`🧪 Resep Baru Dirilis: ${m.name}! (Data +1)`, 'good');
      callbacks.updateHud();
      syncRdCards();
      renderBranchDetail();
      renderBankSection();
      refreshChrome();
    };
  });

  renderBranchDetail();
  renderBankSection();
  syncRdCards();
}
