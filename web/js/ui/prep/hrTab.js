// KOHPITIAM — Prep Tab 5: Karyawan, Stamina/Moral, Spesialisasi Peran & Marketing (Partial DOM Updates)

import { PREP_BALANCE, TEAM_STATS_BALANCE } from '../../config/balanceConfig.js';
import { EMPLOYEE_ROSTER_POOL, MARKETING_CAMPAIGNS } from '../../data/gameData.js';
import {
  formatRp,
  getDailyPayroll,
  getEmployeeConditionFactor,
  getEmployeeRoleSpec,
  getTeamStats,
  normalizeEmployeeRecord,
  recordCashTransaction
} from '../../engine/state.js';
import { drawPortrait } from '../../render/pixelSprites.js';
import { sfx } from '../../engine/audio.js';

function getBarColor(val) {
  if (val >= 60) return '#45d19e';
  if (val >= 35) return '#f59e0b';
  return '#e85d5d';
}

function renderEmployeeCard(state, emp, isHired, isFirstHired = false) {
  const spec = getEmployeeRoleSpec(emp);
  const cond = isHired ? getEmployeeConditionFactor(emp) : null;
  const isResting = Boolean(isHired && emp.restingToday);
  const statRow = (key, label, val, fillColor = '') => `
    <div class="stat-bar-row" data-stat-key="${key}">
      <div style="display:flex;justify-content:space-between;"><span>${label}</span><strong class="mono stat-val">${val}</strong></div>
      <div class="stat-track"><div class="stat-fill" style="width:${val}%;${fillColor ? `background:${fillColor};` : ''}"></div></div>
    </div>
  `;
  const condColor = cond ? (cond.tier === 'fit' ? '#7be3b3' : cond.tier === 'tired' ? '#ffd166' : '#ff8585') : '#7be3b3';

  return `
    <div class="emp-card ${isHired ? 'hired' : ''} ${isResting ? 'resting' : ''}" data-emp-card="${emp.id}" ${isFirstHired ? 'data-tour="hr-active-card"' : ''} style="${isResting ? 'opacity:0.78;border-style:dashed;' : ''}">
      <div class="emp-head">
        <canvas class="emp-portrait" data-emp-port="${emp.portrait}" width="128" height="128"></canvas>
        <div>
          <strong style="color:var(--gold-bright);font-size:14px;">${emp.name}</strong>
          <div style="font-size:12px;color:var(--jade-glow);font-weight:700;">${emp.role}</div>
          <div class="mono" style="font-size:12px;margin-top:2px;">Gaji: ${formatRp(emp.dailyWage)}/hr</div>
        </div>
      </div>
      <div style="font-size:12px;padding:5px 8px;border-radius:6px;background:rgba(44,165,125,0.14);border:1px solid rgba(69,209,158,0.28);color:#c7f9e5;margin:4px 0;">
        <strong>${spec.icon} ${spec.label}:</strong> ${spec.summary}
      </div>
      <p style="font-size:12px;color:var(--text-muted);line-height:1.4;">${emp.bio}</p>
      ${
        isHired
          ? `<div style="margin:6px 0;padding:6px 8px;border-radius:6px;background:rgba(12,18,15,0.55);border:1px solid rgba(255,255,255,0.08);">
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                <span class="emp-cond-label" style="color:${condColor};font-weight:700;">
                  ${isResting ? '🛌 Cuti Istirahat (+45 Energi, +15 Moral)' : `Kondisi: ${cond.label} (Output ${Math.round(cond.conditionMult * 100)}%)`}
                </span>
                ${emp.assignedBranch ? `<span style="color:#ffd166;">📍 Cabang</span>` : ''}
              </div>
              <div class="stat-bars" style="margin:0;">
                ${statRow('currentStamina', '⚡ Energi Shift', cond.stamina, getBarColor(cond.stamina))}
                ${statRow('morale', '😊 Moral Kerja', cond.morale, getBarColor(cond.morale))}
              </div>
            </div>`
          : ''
      }
      <div class="stat-bars">
        ${statRow('speed', '⚡ Kecepatan', emp.stats.speed)}
        ${statRow('quality', '☕ Kualitas', emp.stats.quality)}
        ${statRow('service', '😊 Layanan', emp.stats.service)}
        ${statRow('stamina', '🔋 Ketahanan', emp.stats.stamina)}
      </div>
      <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap;">
        ${
          isHired
            ? (() => {
                const tr = PREP_BALANCE.hrTraining;
                const trainCapped = (state.hrTrainCountToday || 0) >= tr.maxSessionsPerDay;
                const trainDisabled = trainCapped || state.kas < tr.cost;
                return `
            <button class="btn btn-secondary bonus-emp-btn" data-emp="${emp.id}" style="flex:1;padding:6px;font-size:12px;" ${trainDisabled ? 'disabled' : ''}>
              ${trainCapped ? '✓ Kuota Latih Habis' : `🎓 Latih & Bonus (+${tr.staminaRecover}⚡, ${formatRp(tr.cost)})`}
            </button>
            <button class="btn ${isResting ? 'btn-gold' : 'btn-secondary'} rest-emp-btn" data-emp="${emp.id}" style="padding:6px 9px;font-size:12px;" ${emp.assignedBranch ? 'disabled title="Staf bertugas di cabang"' : ''}>
              ${isResting ? '✅ Masuk' : '🛌 Istirahat'}
            </button>
            <button class="btn btn-danger fire-emp-btn" data-emp="${emp.id}" style="padding:6px 10px;font-size:12px;">
              Pecat
            </button>`;
              })()
            : `
            <button class="btn btn-primary hire-emp-btn" data-emp="${emp.id}" style="width:100%;padding:7px;font-size:12px;" ${state.kas < emp.hireFee ? 'disabled' : ''}>
              + Rekrut ${emp.hireFee > 0 ? `(Biaya ${formatRp(emp.hireFee)})` : '(Gratis)'}
            </button>`
        }
      </div>
    </div>
  `;
}

export function renderHrTab(mainCol, ctx) {
  const { state, callbacks, refreshChrome } = ctx;
  for (const emp of state.employees || []) normalizeEmployeeRecord(emp);

  mainCol.innerHTML = `
    <div class="panel-card">
      <h3>
        <span id="hr-active-title"></span>
        <span id="hr-active-summary" class="mono text-warn" style="font-size:13px;"></span>
      </h3>
      <div id="hr-role-summary" data-tour="hr-shift-bar" style="font-size:12px;margin-bottom:10px;padding:7px 10px;border-radius:8px;background:rgba(15,24,20,0.72);border:1px solid rgba(69,209,158,0.25);"></div>
      <div id="hr-active-body" data-tour="hr-active-body"></div>
    </div>

    <div class="panel-card" data-tour="hr-candidates">
      <h3>📋 Bursa Pencari Kerja (Rekrut Karyawan Sesuai Peran, Stats & Budget)</h3>
      <p style="font-size:12px;color:var(--text-muted);margin-bottom:12px;">
        Setiap peran membawa <strong>spesialisasi unik</strong> (Kasir, Roaster, Pelayan, Logistik, Manajer)! Jaga <strong>Energi Shift & Moral</strong> agar output tim tetap prima.
      </p>
      <div id="hr-candidates-body" class="hr-grid"></div>
    </div>

    <div class="panel-card">
      <h3>📣 Kampanye Pemasaran (Marketing)</h3>
      <div id="hr-marketing-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;">
        ${MARKETING_CAMPAIGNS.map((camp) => `
          <div class="furn-shop-card" data-camp-card="${camp.id}">
            <div>
              <strong style="color:var(--gold-bright);font-size:14px;">${camp.icon} ${camp.name}</strong>
              <p style="font-size:12px;color:var(--text-muted);margin-top:4px;">${camp.effect}</p>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;">
              <strong class="mono">${formatRp(camp.cost)}</strong>
              <button class="btn btn-primary buy-camp-btn" data-camp="${camp.id}" style="padding:6px 12px;font-size:12px;"></button>
            </div>
          </div>`).join('')}
      </div>
    </div>
  `;

  const activeTitleEl = mainCol.querySelector('#hr-active-title');
  const activeSummaryEl = mainCol.querySelector('#hr-active-summary');
  const roleSummaryEl = mainCol.querySelector('#hr-role-summary');
  const activeBodyEl = mainCol.querySelector('#hr-active-body');
  const candBodyEl = mainCol.querySelector('#hr-candidates-body');

  function syncHeaderSummary() {
    const maxTrain = PREP_BALANCE.hrTraining.maxSessionsPerDay;
    const usedTrain = state.hrTrainCountToday || 0;
    const team = getTeamStats(state);
    if (activeTitleEl) {
      activeTitleEl.textContent = `👥 Tim Karyawan Aktif (${state.employees.length} Staf)`;
    }
    if (activeSummaryEl) {
      activeSummaryEl.textContent = `Total Gaji: ${formatRp(getDailyPayroll(state))}/hari • Latih: ${usedTrain}/${maxTrain}`;
    }
    if (roleSummaryEl) {
      const roleBadges = team.activeRoles.length
        ? team.activeRoles
            .map(
              (r) =>
                `<span class="pixel-badge" style="font-size:12px;padding:3px 7px;">${r.icon} ${r.label}${r.count > 1 ? ` ×${r.count}` : ''}: ${r.summary}</span>`
            )
            .join(' ')
        : `<span style="color:var(--text-muted);">Belum ada staf aktif di kedai utama (Mode Awen Solo • 72% Speed).</span>`;
      const restNote = team.restingCount > 0 ? ` • <strong class="text-warn">${team.restingCount} staf istirahat</strong>` : '';
      roleSummaryEl.innerHTML = `
        <div style="margin-bottom:5px;">
          <strong>Kondisi Shift Kedai Utama:</strong>
          <span class="mono" style="color:${getBarColor(team.avgConditionPct)};">Output ${team.avgConditionPct}%</span>
          (⚡ Energi ${team.avgStamina}% • 😊 Moral ${team.avgMorale}% • Speed ${Math.round(team.speedMult * 100)}%)${restNote}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">${roleBadges}</div>
      `;
    }
  }

  function syncEmployeeCardCondition(emp) {
    const card = activeBodyEl.querySelector(`[data-emp-card="${emp.id}"]`);
    if (!card) return;
    const cond = getEmployeeConditionFactor(emp);
    const isResting = Boolean(emp.restingToday);
    card.classList.toggle('resting', isResting);
    card.style.opacity = isResting ? '0.78' : '';
    card.style.borderStyle = isResting ? 'dashed' : '';

    const condLabel = card.querySelector('.emp-cond-label');
    if (condLabel) {
      const condColor = cond.tier === 'fit' ? '#7be3b3' : cond.tier === 'tired' ? '#ffd166' : '#ff8585';
      condLabel.style.color = condColor;
      condLabel.textContent = isResting
        ? '🛌 Cuti Istirahat (+45 Energi, +15 Moral)'
        : `Kondisi: ${cond.label} (Output ${Math.round(cond.conditionMult * 100)}%)`;
    }

    for (const [key, val] of [
      ['currentStamina', cond.stamina],
      ['morale', cond.morale],
      ['speed', emp.stats.speed],
      ['service', emp.stats.service]
    ]) {
      const row = card.querySelector(`[data-stat-key="${key}"]`);
      if (!row) continue;
      const valEl = row.querySelector('.stat-val');
      const fillEl = row.querySelector('.stat-fill');
      if (valEl) valEl.textContent = String(val);
      if (fillEl) {
        fillEl.style.width = `${val}%`;
        if (key === 'currentStamina' || key === 'morale') {
          fillEl.style.background = getBarColor(val);
        }
      }
    }

    const restBtn = card.querySelector('.rest-emp-btn');
    if (restBtn) {
      restBtn.className = `btn ${isResting ? 'btn-gold' : 'btn-secondary'} rest-emp-btn`;
      restBtn.textContent = isResting ? '✅ Masuk' : '🛌 Istirahat';
    }
  }

  function syncAffordabilityAndButtons() {
    const tr = PREP_BALANCE.hrTraining;
    const trainCapped = (state.hrTrainCountToday || 0) >= tr.maxSessionsPerDay;

    activeBodyEl.querySelectorAll('.bonus-emp-btn').forEach((btn) => {
      btn.disabled = trainCapped || state.kas < tr.cost;
      btn.textContent = trainCapped ? '✓ Kuota Latih Habis' : `🎓 Latih & Bonus (+${tr.staminaRecover}⚡, ${formatRp(tr.cost)})`;
    });

    candBodyEl.querySelectorAll('.hire-emp-btn').forEach((btn) => {
      const cand = EMPLOYEE_ROSTER_POOL.find((e) => e.id === btn.dataset.emp);
      if (cand) btn.disabled = state.kas < cand.hireFee;
    });

    mainCol.querySelectorAll('.buy-camp-btn').forEach((btn) => {
      const camp = MARKETING_CAMPAIGNS.find((c) => c.id === btn.dataset.camp);
      if (!camp) return;
      const rem = state.campaigns[camp.id] || 0;
      const canAfford = state.kas >= camp.cost;
      btn.className = `btn ${rem > 0 ? 'btn-secondary' : 'btn-primary'} buy-camp-btn`;
      btn.disabled = rem > 0 || !canAfford;
      btn.textContent = rem > 0 ? `Aktif (${rem} hari)` : 'Aktifkan';
    });
  }

  function renderRosterSections() {
    const hiredIds = new Set(state.employees.map((e) => e.id));
    const candidates = EMPLOYEE_ROSTER_POOL.filter(
      (e) => !hiredIds.has(e.id) && !(e.id === 'kaksiti' && state.flags.kaksitiLeft)
    );

    syncHeaderSummary();

    activeBodyEl.innerHTML =
      state.employees.length === 0
        ? `<p style="font-size:13px;color:var(--text-muted);">Kamu bekerja sendirian (Awen Solo). Hemat gaji Rp0/hari, tetapi kecepatan layanan lebih lambat (72%). Rekrut karyawan di bawah saat omzet mulai ramai!</p>`
        : `<div class="hr-grid">${state.employees.map((emp, idx) => renderEmployeeCard(state, emp, true, idx === 0)).join('')}</div>`;

    candBodyEl.innerHTML = candidates.map((cand) => renderEmployeeCard(state, cand, false)).join('');

    activeBodyEl.querySelectorAll('canvas[data-emp-port]').forEach((c) => drawPortrait(c, c.dataset.empPort));
    candBodyEl.querySelectorAll('canvas[data-emp-port]').forEach((c) => drawPortrait(c, c.dataset.empPort));

    // Bind Hire
    candBodyEl.querySelectorAll('.hire-emp-btn').forEach((btn) => {
      btn.onclick = () => {
        const cand = EMPLOYEE_ROSTER_POOL.find((e) => e.id === btn.dataset.emp);
        if (!cand) return;
        if (state.kas < cand.hireFee) {
          sfx.error();
          callbacks.toast('Kas tidak cukup untuk biaya rekrutmen!', 'bad');
          return;
        }
        recordCashTransaction(state, 'hr', -cand.hireFee, `Rekrut Staf: ${cand.name}`);
        state.employees.push(
          normalizeEmployeeRecord({
            ...JSON.parse(JSON.stringify(cand)),
            currentStamina: TEAM_STATS_BALANCE.defaultCurrentStamina,
            morale: TEAM_STATS_BALANCE.defaultMorale,
            restingToday: false,
            daysWorked: 0
          })
        );
        sfx.win();
        const spec = getEmployeeRoleSpec(cand);
        callbacks.toast(`${cand.name} (${spec.icon} ${spec.label}: ${spec.summary}) resmi bergabung!`, 'good');
        callbacks.updateHud();
        renderRosterSections();
        syncAffordabilityAndButtons();
        refreshChrome(`Rekrut ${cand.name}`);
      };
    });

    // Bind Train & Bonus (partial in-place stat, stamina, morale & quota update!)
    activeBodyEl.querySelectorAll('.bonus-emp-btn').forEach((btn) => {
      btn.onclick = () => {
        const emp = state.employees.find((e) => e.id === btn.dataset.emp);
        const tr = PREP_BALANCE.hrTraining;
        const usedToday = state.hrTrainCountToday || 0;
        if (!emp) return;
        if (usedToday >= tr.maxSessionsPerDay) {
          sfx.error();
          callbacks.toast(`Kuota pelatihan staf hari ini sudah habis (maks ${tr.maxSessionsPerDay}×/hari).`, 'warn');
          return;
        }
        if (state.kas < tr.cost) return;
        recordCashTransaction(state, 'hr', -tr.cost, `Pelatihan & Bonus Staf: ${emp.name}`);
        emp.morale = Math.min(tr.maxMorale, (emp.morale || 80) + tr.moraleGain);
        emp.currentStamina = Math.min(100, (emp.currentStamina ?? 100) + tr.staminaRecover);
        emp.stats.speed = Math.min(tr.maxStat, emp.stats.speed + tr.speedGain);
        emp.stats.service = Math.min(tr.maxStat, emp.stats.service + tr.serviceGain);
        state.percaya += tr.percayaGain;
        state.hrTrainCountToday = usedToday + 1;
        if (!Array.isArray(state.hrTrainedIdsToday)) state.hrTrainedIdsToday = [];
        state.hrTrainedIdsToday.push(emp.id);
        sfx.serve();
        callbacks.toast(
          `Bonus & pelatihan ${formatRp(tr.cost)} untuk ${emp.name}! Energi +${tr.staminaRecover}, Moral +${tr.moraleGain}, Speed/Service +${tr.speedGain}, Percaya +${tr.percayaGain}.`,
          'good'
        );

        syncEmployeeCardCondition(emp);
        syncHeaderSummary();
        syncAffordabilityAndButtons();
        callbacks.updateHud();
        refreshChrome();
      };
    });

    // Bind Rest / Shift Toggle (partial in-place DOM update!)
    activeBodyEl.querySelectorAll('.rest-emp-btn').forEach((btn) => {
      btn.onclick = () => {
        const emp = state.employees.find((e) => e.id === btn.dataset.emp);
        if (!emp || emp.assignedBranch) return;
        emp.restingToday = !emp.restingToday;
        sfx.click();
        callbacks.toast(
          emp.restingToday
            ? `🛌 ${emp.name} dijadwalkan istirahat hari ini (pulih +${TEAM_STATS_BALANCE.restStaminaRecover} Energi & +${TEAM_STATS_BALANCE.restMoraleRecover} Moral saat tutup).`
            : `✅ ${emp.name} kembali masuk jadwal shift hari ini!`,
          emp.restingToday ? 'info' : 'good'
        );
        syncEmployeeCardCondition(emp);
        syncHeaderSummary();
        callbacks.updateHud();
        refreshChrome(emp.restingToday ? `Jadwal Cuti ${emp.name}` : `Aktifkan Shift ${emp.name}`);
      };
    });

    // Bind Fire
    activeBodyEl.querySelectorAll('.fire-emp-btn').forEach((btn) => {
      btn.onclick = () => {
        const emp = state.employees.find((e) => e.id === btn.dataset.emp);
        if (!emp) return;
        state.employees = state.employees.filter((e) => e.id !== emp.id);
        sfx.click();
        callbacks.toast(`${emp.name} diberhentikan dari tim (hemat ${formatRp(emp.dailyWage)}/hari).`, 'warn');
        callbacks.updateHud();
        renderRosterSections();
        syncAffordabilityAndButtons();
        refreshChrome(`Berhentikan ${emp.name}`);
      };
    });
  }

  // Bind Marketing buttons ONCE (partial update on click!)
  mainCol.querySelectorAll('.buy-camp-btn').forEach((btn) => {
    btn.onclick = () => {
      const camp = MARKETING_CAMPAIGNS.find((c) => c.id === btn.dataset.camp);
      if (!camp || state.kas < camp.cost || (state.campaigns[camp.id] || 0) > 0) return;
      recordCashTransaction(state, 'marketing', -camp.cost, `Kampanye: ${camp.name}`);
      state.campaigns[camp.id] = camp.durationDays;
      sfx.win();
      callbacks.toast(`Kampanye aktif: ${camp.name} (${camp.durationDays} hari)!`, 'good');
      callbacks.updateHud();
      syncAffordabilityAndButtons();
      refreshChrome();
    };
  });

  renderRosterSections();
  syncAffordabilityAndButtons();
}
