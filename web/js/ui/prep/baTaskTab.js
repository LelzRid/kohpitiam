// KOHPITIAM — Prep Tab 1: Tugas Analisis Bisnis (BA Task)

import { CLOSING_BALANCE, PREP_BALANCE } from '../../config/balanceConfig.js';
import { MENUS } from '../../data/gameData.js';
import { adjustBond, formatRp, recordCashTransaction } from '../../engine/state.js';
import { sfx } from '../../engine/audio.js';

function applyBaChoice(choiceId, ctx) {
  const { state, callbacks } = ctx;
  if (state.baTaskChoice) return;
  state.baTaskChoice = choiceId;
  sfx.stamp();
  const bt = PREP_BALANCE.baTasks;

  if (state.day === 1) {
    if (choiceId === 'prune_menu') {
      state.flags.prunedMenu = true;
      state.enabledMenus.kaya_bun_warisan = false;
      state.data += bt.day1.pruneMenuDataDelta;
      const wasteCutPct = Math.round((1 - CLOSING_BALANCE.prunedMenuWasteMult) * 100);
      callbacks.toast(`Analisis Pareto diterapkan! Menu dipangkas ke 6 item terlaris (Data +${bt.day1.pruneMenuDataDelta}, Waste -${wasteCutPct}%).`, 'good');
    } else {
      state.percaya += bt.day1.keepHeritagePercayaDelta;
      callbacks.toast(`Menu warisan Pak Hok dipertahankan! (Percaya +${bt.day1.keepHeritagePercayaDelta})`, 'good');
    }
  } else if (state.day === 2) {
    if (choiceId === 'bundle_pagi') {
      state.enabledMenus.paket_pagi = true;
      state.dayModifiers.bundleBoost = true;
      state.data += bt.day2.bundleDataDelta;
      state.percaya += bt.day2.bundlePercayaDelta;
      callbacks.toast(`Paket Pagi Hemat diluncurkan! (Data +${bt.day2.bundleDataDelta}, Percaya +${bt.day2.bundlePercayaDelta})`, 'good');
    } else {
      for (const m of MENUS) {
        state.menuPrices[m.id] =
          Math.round((state.menuPrices[m.id] * bt.day2.raisePriceMult) / bt.day2.raisePriceRoundStep) *
          bt.day2.raisePriceRoundStep;
      }
      state.percaya += bt.day2.raisePricePercayaDelta;
      const raisePct = Math.round((bt.day2.raisePriceMult - 1) * 100);
      callbacks.toast(`Semua harga menu dinaikkan +${raisePct}%! (Percaya ${bt.day2.raisePricePercayaDelta})`, 'warn');
    }
  } else if (state.day === 3) {
    if (choiceId === 'reject_darto') {
      state.percaya += bt.day3.rejectDartoPercayaDelta;
      state.data += bt.day3.rejectDartoDataDelta;
      callbacks.toast(`Tawaran kopi oplosan Bang Darto ditolak! Kualitas terjaga (Percaya +${bt.day3.rejectDartoPercayaDelta}, Data +${bt.day3.rejectDartoDataDelta}).`, 'good');
    } else {
      state.flags.usedCheapIngredients = true;
      state.dayModifiers.cheapKopiToday = true;
      recordCashTransaction(state, 'ba_task', bt.day3.acceptDartoCashGain, 'BA Task H3: Efisiensi Kopi Murah');
      state.percaya += bt.day3.acceptDartoPercayaDelta;
      const discPct = Math.round((1 - bt.day3.cheapKopiPriceMult) * 100);
      callbacks.toast(`Kopi murah campuran jagung dibeli! Kas +${formatRp(bt.day3.acceptDartoCashGain)}, harga kopi -${discPct}%, Percaya ${bt.day3.acceptDartoPercayaDelta}.`, 'bad');
    }
  } else if (state.day === 4) {
    if (choiceId === 'pay_siti') {
      if (state.kas < bt.day4.paySitiCost) {
        state.baTaskChoice = null;
        sfx.error();
        callbacks.toast(`Kas tidak cukup ${formatRp(bt.day4.paySitiCost)} untuk membayar tunggakan Kak Siti!`, 'bad');
        return;
      }
      recordCashTransaction(state, 'ba_task', -bt.day4.paySitiCost, 'BA Task H4: Tunggakan Gaji Kak Siti');
      state.percaya += bt.day4.paySitiPercayaDelta;
      adjustBond(state, 'kaksiti', 1);
      const siti = state.employees.find((e) => e.id === 'kaksiti');
      if (siti) siti.morale = bt.day4.paySitiMorale;
      callbacks.toast(`Tunggakan Kak Siti dibayar ${formatRp(bt.day4.paySitiCost)}! Moral staf ${bt.day4.paySitiMorale}% (Percaya +${bt.day4.paySitiPercayaDelta}, Ikatan Kak Siti +1 ❤️).`, 'good');
    } else {
      state.flags.cutStaffWage = true;
      state.flags.kaksitiLeft = true;
      state.employees = state.employees.filter((e) => e.id !== 'kaksiti');
      state.percaya += bt.day4.letSitiGoPercayaDelta;
      adjustBond(state, 'kaksiti', -2);
      callbacks.toast('Kak Siti keluar dan pindah ke kafe Bryan! Rekrut staf baru di tab HR jika perlu.', 'bad');
    }
  } else if (state.day === 5) {
    if (choiceId === 'reject_bryan_check') {
      state.percaya += bt.day5.rejectBryanPercayaDelta;
      state.data += bt.day5.rejectBryanDataDelta;
      callbacks.toast(`Cek Rp300 juta Bryan ditolak mentah-mentah! (Percaya +${bt.day5.rejectBryanPercayaDelta}, Data +${bt.day5.rejectBryanDataDelta})`, 'good');
    } else {
      state.flags.keptBryanCheck = true;
      recordCashTransaction(state, 'ba_task', bt.day5.keepBryanCashGain, 'BA Task H5: Pemangkasan Darurat Dapur');
      state.percaya += bt.day5.keepBryanPercayaDelta;
      callbacks.toast(`Cek Bryan disimpan di laci & biaya dapur dipangkas (+${formatRp(bt.day5.keepBryanCashGain)}, Percaya ${bt.day5.keepBryanPercayaDelta}).`, 'warn');
    }
  } else if (state.day === 6) {
    if (choiceId === 'promo_es_kampus') {
      if (state.kas >= bt.day6.promoEsCost) {
        recordCashTransaction(state, 'ba_task', -bt.day6.promoEsCost, 'BA Task H6: Gerobak Es & Promo Kampus');
        state.dayModifiers.promoEsKampus = true;
        state.data += bt.day6.promoEsDataDelta;
        callbacks.toast(`Gerobak Es & Promo Online aktif! Take-out +65% hari ini (Data +${bt.day6.promoEsDataDelta}).`, 'good');
      } else {
        state.baTaskChoice = null;
        callbacks.toast(`Kas tidak cukup ${formatRp(bt.day6.promoEsCost)} untuk promo ini!`, 'bad');
        return;
      }
    } else if (choiceId === 'hold_cash') {
      state.data += bt.day6.holdCashDataDelta;
      callbacks.toast(`Kas ditahan konservatif untuk cicilan bank besok (Data +${bt.day6.holdCashDataDelta}).`, 'good');
    } else if (choiceId === 'franchise_loan') {
      state.flags.tookFranchiseLoan = true;
      recordCashTransaction(state, 'ba_task', bt.day6.franchiseLoanCashGain, 'BA Task H6: Pinjaman Ekspansi Investor');
      state.data += bt.day6.franchiseLoanDataDelta;
      callbacks.toast(`Pinjaman Ekspansi Investor diterima (+${formatRp(bt.day6.franchiseLoanCashGain)}, Data +${bt.day6.franchiseLoanDataDelta})! Jalur Waralaba terbuka.`, 'good');
    }
  }

  callbacks.updateHud();
  ctx.switchTab('supply');
}

export function renderBaTaskTab(mainCol, ctx) {
  const { state, dayCfg } = ctx;
  const task = dayCfg.baTask;
  if (!task) {
    mainCol.innerHTML = '';
    return;
  }

  const isChosen = Boolean(state.baTaskChoice);

  mainCol.innerHTML = `
    <div id="ba-decision-block" class="panel-card ba-task-card" data-tour="prep-task-card">
      <h3>🧠 ${task.title}</h3>
      <p style="font-size:13.5px;line-height:1.45;color:var(--text-light);margin-bottom:4px;">${task.summary || task.desc}</p>

      <div class="decision-banner ${isChosen ? 'resolved' : ''}">
        <span>${isChosen ? '✅ KEPUTUSAN HARI INI SUDAH DIPILIH' : '⚡ WAJIB PILIH 1 KEPUTUSAN SEBELUM BUKA KEDAI'}</span>
        <span class="decision-banner-tag">${isChosen ? '✓ DIPILIH' : 'KLIK 1 KARTU'}</span>
      </div>

      <div class="ba-options">
        ${task.options
          .map((opt, idx) => {
            const reqCash =
              opt.id === 'pay_siti'
                ? PREP_BALANCE.baTasks.day4.paySitiCost
                : opt.id === 'promo_es_kampus'
                  ? PREP_BALANCE.baTasks.day6.promoEsCost
                  : 0;
            const lackingCash = !isChosen && reqCash > 0 && state.kas < reqCash;
            const selected = state.baTaskChoice === opt.id;
            const chips = Array.isArray(opt.chips)
              ? opt.chips
              : [{ text: opt.impact, tone: 'info' }];
            const ctaText = selected
              ? '✓ DIPILIH'
              : lackingCash
                ? 'KAS KURANG'
                : isChosen
                  ? 'TERKUNCI'
                  : 'PILIH INI →';
            const ctaCls = lackingCash ? 'locked' : '';
            return `
          <button class="ba-option-btn ${selected ? 'selected' : ''}" data-choice="${opt.id}" ${isChosen || lackingCash ? 'disabled' : ''}>
            <div class="decision-card-head">
              <span class="decision-num">${idx + 1}</span>
              <div class="ba-option-title">${opt.title}</div>
            </div>
            <div class="decision-chips">
              ${chips.map((c) => `<span class="decision-chip ${c.tone || ''}">${c.text}</span>`).join('')}
              ${lackingCash ? `<span class="decision-chip neg">Butuh ${formatRp(reqCash)}</span>` : ''}
            </div>
            <div class="decision-card-foot">
              <span class="decision-card-cta ${ctaCls}">${ctaText}</span>
            </div>
          </button>`;
          })
          .join('')}
      </div>

      ${
        task.chartData
          ? `
        <div style="margin-top:12px;background:#141c18;padding:12px;border-radius:8px;border:1px solid var(--border-subtle);">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;font-weight:700;">DATA PENJUALAN PAK HOK (% OMZET)</div>
          ${task.chartData
            .map(
              (d) => `
            <div style="display:grid;grid-template-columns:150px 1fr 45px;align-items:center;gap:8px;margin-bottom:6px;font-size:12px;">
              <span>${d.label}</span>
              <div style="height:12px;background:#26332d;border-radius:6px;overflow:hidden;">
                <div style="width:${d.val}%;height:100%;background:${d.val >= 24 ? 'var(--jade-glow)' : 'var(--warning)'};"></div>
              </div>
              <strong class="mono">${d.val}%</strong>
            </div>`
            )
            .join('')}
        </div>`
          : ''
      }

      <details class="decision-detail">
        <summary>ℹ️ Lihat Detail &amp; Pertimbangan Bisnis</summary>
        <p style="margin-bottom:8px;color:var(--text-light);">${task.desc}</p>
        ${task.options
          .map((opt, idx) => `<div style="margin-bottom:4px;"><strong>${idx + 1}. ${opt.title}:</strong> ${opt.desc}</div>`)
          .join('')}
      </details>
    </div>
  `;

  mainCol.querySelectorAll('.ba-option-btn').forEach((btn) => {
    btn.onclick = () => applyBaChoice(btn.dataset.choice, ctx);
  });
}
