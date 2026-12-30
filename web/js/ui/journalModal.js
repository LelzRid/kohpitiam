// KOHPITIAM — Awen's Red Book Journal & Stardew-Style Character Bonds (With Real Gameplay Perks!)

import {
  DEFAULT_TUTORIAL_PROGRESS,
  getBondEffects,
  isTutorialAutoDisabled,
  resetAllTutorials,
  setTutorialAutoDisabled
} from '../engine/state.js';
import { drawPortrait } from '../render/pixelSprites.js';
import { sfx } from '../engine/audio.js';

const BOND_PROFILES = [
  {
    id: 'pakhok',
    name: 'Pak Hok (Ayah)',
    role: 'Pendiri Kedai Kopi Hok Seng (1998)',
    bio: 'Pria lembut yang mendedikasikan hidupnya meracik kopi saring & roti srikaya. Meski gagap teknologi, hatinya adalah jiwa kedai ini.',
    quotes: [
      'Ayah khawatir kita kehilangan kedai ini...',
      'Melihatmu berjuang membuat Ayah kembali punya harapan.',
      'Ayah bangga sekali padamu, Wen. Kopi kita terasa lebih hangat hari ini!'
    ]
  },
  {
    id: 'kaksiti',
    name: 'Kak Siti',
    role: 'Barista Senior & Tulang Punggung Dapur',
    bio: 'Sudah bekerja bertahun-tahun bersama Pak Hok. Seduhan teh tarik dan kopi susunya selalu ditunggu pelanggan pagi.',
    quotes: [
      'Saya harap kondisi keuangan kedai cepat membaik, Mas...',
      'Senang sekali kerja bareng Mas Awen! Dapur jadi makin rapi!',
      'Kedai Hok Seng sudah seperti rumah kedua buat saya, Mas!'
    ]
  },
  {
    id: 'engkong',
    name: 'Engkong Lim',
    role: 'Pelanggan Tetap Sejak 1998',
    bio: 'Pensiunan bijak yang hafal sejarah seluruh Pecinan Raya. Paling sensitif terhadap kualitas biji kopi asli.',
    quotes: [
      'Jangan sampai kualitas kopi Pak Hok berubah ya, Nak...',
      'Hahaha, kopi hari ini mantap! Persis seperti tahun 98!',
      'Kalau ada yang berani mengganggu kedai ini, Engkong dan warga siap pasang badan!'
    ]
  },
  {
    id: 'ratna',
    name: 'Bu Ratna',
    role: 'Petugas Kreditur Bank Nusantara',
    bio: 'Tegas, profesional, dan hanya percaya pada angka pembukuan yang transparan. Penentu nasib kedai di Hari ke-7.',
    quotes: [
      'Saya hanya melihat fakta arus kas dan rasio solvabilitas.',
      'Pembukuan Saudara Awen mulai terlihat terstruktur dan meyakinkan.',
      'Integritas data Anda luar biasa—sangat jarang UMKM serapi ini!'
    ]
  },
  {
    id: 'bryan',
    name: 'Bryan (Rival)',
    role: 'Pemilik Bryan Modern Cafe',
    bio: 'Pengusaha muda agresif di seberang jalan yang percaya modal besar & estetika neon selalu mengalahkan tradisi.',
    quotes: [
      'Kopitiam tua kalian cuma tinggal tunggu tanggal lelang!',
      'Lumayan juga cara main analisismu... tapi aku nggak akan kalah!',
      'Jujur, aku mulai respek sama cara kamu mengelola bisnis ini, Wen.'
    ]
  }
];

export function renderJournalModal(root, state, opts = {}) {
  let tab = 'memories';

  function render() {
    const entries = state.journalEntries || [];
    const bondFx = getBondEffects(state);
    const totalTours = Object.keys(DEFAULT_TUTORIAL_PROGRESS).length;
    const doneTours = Object.keys(DEFAULT_TUTORIAL_PROGRESS).filter((k) => Boolean(state.tutorialProgress?.[k])).length;
    const autoOff = isTutorialAutoDisabled(state);

    root.innerHTML = `
      <div class="ba-tablet-tabs">
        <button class="ba-tab-btn ${tab === 'memories' ? 'active' : ''}" data-jtab="memories">📜 Catatan Kenangan Awen (${entries.length})</button>
        <button class="ba-tab-btn ${tab === 'bonds' ? 'active' : ''}" data-jtab="bonds">❤️ Ikatan Karakter (${bondFx.unlockedCount}/5 Efek Aktif)</button>
      </div>

      ${
        tab === 'memories'
          ? `
          <div class="journal-book-page">
            ${
              entries.length === 0
                ? `<p style="color:#5c3a21;font-style:italic;">Belum ada catatan kenangan...</p>`
                : entries
                    .map(
                      (e) => `
                    <div class="journal-entry">
                      <div class="journal-entry-head">
                        <strong>📖 ${e.title}</strong>
                        <span>Hari ${e.day}</span>
                      </div>
                      <p>"${e.text}"</p>
                    </div>`
                    )
                    .join('')
            }
          </div>`
          : `
          <div style="margin-bottom:12px;padding:8px 12px;border-radius:8px;background:rgba(44,165,125,0.14);border:1px solid rgba(69,209,158,0.32);font-size:12.5px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <span>✨ <strong>Efek Gameplay Ikatan Karakter:</strong> Capai ambang hati (❤️) tiap tokoh lewat pilihan cerita &amp; keputusan bisnis untuk membuka bonus permanen!</span>
            <span class="pixel-badge gold">${bondFx.unlockedCount} / 5 AKTIF</span>
          </div>
          <div class="hr-grid">
            ${BOND_PROFILES.map((p) => {
              const perk = bondFx.perks[p.id];
              const hearts = perk.hearts;
              const heartStr = '❤️'.repeat(hearts) + '🤍'.repeat(5 - hearts);
              const quote = hearts >= 4 ? p.quotes[2] : hearts >= 2 ? p.quotes[1] : p.quotes[0];
              const statusBadge = perk.unlocked
                ? `<span class="pixel-badge gold" style="font-size:12px;padding:3px 7px;">✅ EFEK AKTIF (❤️ ${hearts}/${perk.threshold})</span>`
                : perk.blockedNote
                  ? `<span class="pixel-badge danger" style="font-size:12px;padding:3px 7px;">⚠️ NONAKTIF</span>`
                  : `<span class="pixel-badge" style="font-size:12px;padding:3px 7px;">🔒 BUTUH ❤️ ${perk.threshold} (${hearts}/${perk.threshold})</span>`;

              return `
                <div class="emp-card ${perk.unlocked ? 'hired' : ''}" data-bond-card="${p.id}">
                  <div class="emp-head">
                    <canvas class="emp-portrait" data-jport="${p.id}" width="128" height="128"></canvas>
                    <div>
                      <strong style="color:var(--gold-bright);font-size:15px;">${p.name}</strong>
                      <div style="font-size:12px;color:var(--jade-glow);font-weight:700;">${p.role}</div>
                      <div style="font-size:14px;margin-top:4px;letter-spacing:2px;">${heartStr}</div>
                    </div>
                  </div>
                  <p style="font-size:12.5px;color:var(--text-muted);line-height:1.45;">${p.bio}</p>
                  <div class="bond-perk-box" style="margin:6px 0;padding:8px 10px;border-radius:8px;background:${perk.unlocked ? 'rgba(44,165,125,0.18)' : 'rgba(255,255,255,0.04)'};border:1px solid ${perk.unlocked ? 'var(--jade-glow)' : 'rgba(255,255,255,0.12)'};font-size:12px;line-height:1.45;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;flex-wrap:wrap;">
                      <strong style="color:${perk.unlocked ? '#ffd166' : 'var(--text-light)'};">${perk.title}</strong>
                      ${statusBadge}
                    </div>
                    <div style="color:${perk.unlocked ? '#c7f9e5' : 'var(--text-muted)'};">
                      ${perk.blockedNote ? perk.blockedNote : perk.effectSummary}
                    </div>
                  </div>
                  <div style="background:rgba(15,22,19,0.55);border-left:3px solid var(--gold);padding:8px 10px;border-radius:6px;font-size:12px;font-style:italic;color:var(--bg-cream);">
                    "${perk.unlocked ? perk.bonusDialog : quote}"
                  </div>
                </div>`;
            }).join('')}
          </div>`
      }

      <div class="journal-help-bar">
        <div>
          <strong style="color:var(--gold-bright);">🧭 Bantuan &amp; Panduan Tur</strong>
          <span style="margin-left:8px;color:var(--text-muted);">Selesai ${doneTours}/${totalTours} layar • Tur otomatis ${autoOff ? 'MATI' : 'AKTIF'}</span>
        </div>
        <div class="journal-help-actions">
          <button id="btn-journal-toggle-tut-auto" type="button" class="btn btn-secondary" style="padding:5px 10px;font-size:12px;">
            ${autoOff ? 'Aktifkan Tur Otomatis' : 'Matikan Tur Otomatis'}
          </button>
          <button id="btn-journal-reset-tut" type="button" class="btn btn-secondary" style="padding:5px 10px;font-size:12px;border-color:rgba(255,209,102,0.5);color:#ffe599;">
            ↺ Reset Semua Tutorial
          </button>
        </div>
      </div>
    `;

    root.querySelectorAll('canvas[data-jport]').forEach((c) => {
      drawPortrait(c, c.dataset.jport);
    });

    root.querySelectorAll('.ba-tab-btn').forEach((b) => {
      b.onclick = () => {
        tab = b.dataset.jtab;
        sfx.click();
        render();
      };
    });

    const toggleAutoBtn = root.querySelector('#btn-journal-toggle-tut-auto');
    if (toggleAutoBtn) {
      toggleAutoBtn.onclick = () => {
        const nextOff = !isTutorialAutoDisabled(state);
        setTutorialAutoDisabled(state, nextOff);
        sfx.click();
        opts.toast?.(
          nextOff ? 'Tur otomatis dimatikan. Kamu tetap bisa buka lewat tombol ? Panduan.' : 'Tur otomatis diaktifkan lagi.',
          'info'
        );
        render();
      };
    }

    const resetTutBtn = root.querySelector('#btn-journal-reset-tut');
    if (resetTutBtn) {
      resetTutBtn.onclick = () => {
        resetAllTutorials(state);
        sfx.click();
        opts.toast?.('Semua panduan direset. Tur akan muncul lagi saat tiap tab dibuka.', 'good');
        render();
      };
    }
  }

  render();
}
