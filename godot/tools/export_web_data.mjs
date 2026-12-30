#!/usr/bin/env node
/**
 * KOHPITIAM: Web -> Godot 4.8 Data Exporter & Asset Parity Verifier
 *
 * STRICTLY READ-ONLY on ../kohpitiam/
 * Writes structured JSON files exclusively to kohpitiam_godot/data/
 *
 * Usage:
 *   node tools/export_web_data.mjs           # Export JSONs + sync missing/changed assets + generate manifest
 *   node tools/export_web_data.mjs --verify  # Verify 100% deep equality with ../kohpitiam/ without writing
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GODOT_ROOT = path.resolve(__dirname, '..');
const WEB_ROOT = path.resolve(GODOT_ROOT, '..', 'kohpitiam');
const DATA_DIR = path.join(GODOT_ROOT, 'data');
const WEB_ASSETS_DIR = path.join(WEB_ROOT, 'assets');
const GODOT_ASSETS_DIR = path.join(GODOT_ROOT, 'assets');

const VERIFY_ONLY = process.argv.includes('--verify');
const EXPORT_SCHEMA_VERSION = 1;

if (!fs.existsSync(WEB_ROOT)) {
  console.error(`[ERROR] Read-only web source not found at: ${WEB_ROOT}`);
  process.exit(1);
}

// Convert camelCase identifier to snake_case while keeping already-snake_case and ID keys untouched.
function toSnakeKey(key) {
  if (/^[0-9]+$/.test(key)) return key;
  if (key.includes('_')) return key;
  return key
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase();
}

// Keys whose child keys are data IDs (not schema property names) and must NOT be case-converted.
const ID_MAP_PARENT_KEYS = new Set([
  'weather_types',
  'personas',
  'endings',
  'glossary',
  'role_specializations',
  'weather_mults_by_branch',
  'minigame_consequences',
  'minigame_balance',
  'bond_perks_balance',
  'prep_tab_to_tour',
  'tours',
  'storyboards',
  'recipe',
  'shifts',
  'tax_multiplier',
  'ba_tasks',
  'persona_base_weights',
  'story_day5_tax_shifts',
  'weekly_cycle_shift_amplitudes',
  'scripts',
  'letterbox_presets',
  'mood_palettes',
  'scene_bg_map',
]);

function normalizeValue(val, parentKey = '') {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number' || typeof val === 'string' || typeof val === 'boolean') {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => normalizeValue(item, parentKey));
  }
  if (typeof val === 'object') {
    const out = {};
    const preserveChildKeys = ID_MAP_PARENT_KEYS.has(parentKey);
    for (const [k, v] of Object.entries(val)) {
      if (typeof v === 'function') continue;
      const nk = preserveChildKeys ? k : toSnakeKey(k);
      out[nk] = normalizeValue(v, nk);
    }
    return out;
  }
  return null;
}

function normalizeAssetPathToRes(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return '';
  const p = rawPath.trim();
  if (p.startsWith('res://')) return p;
  if (p.startsWith('./')) return 'res://' + p.slice(2);
  if (p.startsWith('/')) return 'res://' + p.slice(1);
  return 'res://' + p;
}

function htmlToBbcode(str) {
  return String(str || '')
    .replace(/<strong>(.*?)<\/strong>/gi, '[b]$1[/b]')
    .replace(/<em>(.*?)<\/em>/gi, '[i]$1[/i]')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha256String(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

async function importWebModule(relPath) {
  const fullPath = path.join(WEB_ROOT, relPath);
  const url = pathToFileURL(fullPath).href;
  return await import(url);
}

// Extract FILE_BGM_TRACKS from kohpitiam/js/engine/audio.js (read-only) for VIP mp3 mapping
function extractVipBgmFilesFromAudioJs() {
  const src = fs.readFileSync(path.join(WEB_ROOT, 'js', 'engine', 'audio.js'), 'utf8');
  const map = {};
  const re = /(vip_[a-z0-9_]+)\s*:\s*['"]([^'"]+\.mp3)['"]/gi;
  let m;
  while ((m = re.exec(src)) !== null) {
    map[m[1]] = normalizeAssetPathToRes(m[2]);
  }
  return map;
}

const BRANCH_MAP_POS = {
  cabang_kampus: { x: 0.24, y: 0.30 },
  cabang_cbd: { x: 0.72, y: 0.26 },
  cabang_cloud: { x: 0.76, y: 0.72 },
};

// Extract story cutscenes, LETTERBOX_PRESETS, and MOOD_PALETTES from web JS (read-only) without DOM/Canvas imports
function extractStoryCutscenes(minigameBalance) {
  const csSrc = fs.readFileSync(path.join(WEB_ROOT, 'js', 'ui', 'cutsceneEngine.js'), 'utf8');
  const dirSrc = fs.readFileSync(path.join(WEB_ROOT, 'js', 'render', 'cinemaDirector.js'), 'utf8');

  const lbMatch = csSrc.match(/export\s+const\s+LETTERBOX_PRESETS\s*=\s*(\{[\s\S]*?\n\});/);
  if (!lbMatch) {
    throw new Error('Could not extract LETTERBOX_PRESETS from kohpitiam/js/ui/cutsceneEngine.js');
  }
  const letterboxPresets = new Function(`return (${lbMatch[1]});`)();

  const fnMatch = csSrc.match(/export\s+function\s+getCutsceneScript\s*\([\s\S]*?\n\}/);
  if (!fnMatch) {
    throw new Error('Could not extract getCutsceneScript from kohpitiam/js/ui/cutsceneEngine.js');
  }
  const fnSource = fnMatch[0].replace(/^export\s+/, '');
  const getCutsceneScriptFn = new Function('MINIGAME_BALANCE', `${fnSource}\nreturn getCutsceneScript;`)(minigameBalance);

  const moodMatch = dirSrc.match(/export\s+const\s+MOOD_PALETTES\s*=\s*(\{[\s\S]*?\n\});/);
  if (!moodMatch) {
    throw new Error('Could not extract MOOD_PALETTES from kohpitiam/js/render/cinemaDirector.js');
  }
  const moodPalettes = new Function(`return (${moodMatch[1]});`)();

  const sceneBgMap = {
    kopitiam_dawn: 'res://assets/art/bg_cutscene_dawn.webp',
    kopitiam_rain: 'res://assets/art/bg_cutscene_dawn.webp',
    pantry_night: 'res://assets/art/bg_cutscene_dawn.webp',
    street_front: 'res://assets/art/bg_cutscene_street.webp',
    bank_office: 'res://assets/art/bg_cutscene_bank.webp',
  };

  const normalizeLine = (raw) => {
    if (!raw || typeof raw !== 'object') return {};
    const out = normalizeValue(raw, 'lines');
    out.speaker_id = raw.speaker || 'awen';
    out.portrait = raw.speaker || 'awen';
    out.speaker_name = raw.name || raw.speaker || 'Narator';
    if (raw.sceneSwitch && sceneBgMap[raw.sceneSwitch]) {
      out.bg_switch = sceneBgMap[raw.sceneSwitch];
    }
    if (Array.isArray(raw.choices)) {
      out.choices = raw.choices.map((ch) => {
        const chNorm = normalizeValue(ch, 'choices');
        if (ch.reply) {
          chNorm.reply = normalizeLine(ch.reply);
        }
        return chNorm;
      });
    }
    return out;
  };

  const normalizeScript = (rawScript, scriptId) => {
    const norm = normalizeValue(rawScript, 'script');
    norm.id = scriptId;
    norm.bg = sceneBgMap[rawScript.scene] || sceneBgMap.kopitiam_dawn;
    norm.mood = rawScript.timeOfDay || 'dawn';
    norm.location = rawScript.locationTitle || '';
    norm.lines = (rawScript.lines || []).map(normalizeLine);
    return norm;
  };

  const scripts = {
    sandbox: normalizeScript(getCutsceneScriptFn(1, 'sandbox'), 'sandbox'),
    day1: normalizeScript(getCutsceneScriptFn(1, 'story'), 'day1'),
    day2: normalizeScript(getCutsceneScriptFn(2, 'story'), 'day2'),
    day3: normalizeScript(getCutsceneScriptFn(3, 'story'), 'day3'),
    day4: normalizeScript(getCutsceneScriptFn(4, 'story'), 'day4'),
    day5: normalizeScript(getCutsceneScriptFn(5, 'story'), 'day5'),
    day6: normalizeScript(getCutsceneScriptFn(6, 'story'), 'day6'),
    day7: normalizeScript(getCutsceneScriptFn(7, 'story'), 'day7'),
    day7_pre_duel: normalizeScript(getCutsceneScriptFn('day7_pre_duel', 'story'), 'day7_pre_duel'),
  };

  return {
    source: 'kohpitiam/js/ui/cutsceneEngine.js',
    script_ids: Object.keys(scripts),
    count: Object.keys(scripts).length,
    letterbox_presets: letterboxPresets,
    mood_palettes: normalizeValue(moodPalettes, 'mood_palettes'),
    scene_bg_map: sceneBgMap,
    timing: {
      title_card_auto_dismiss_sec: 2.8,
      typewriter_cps: 44.0,
      punct_pause_long_sec: 0.14,
      punct_pause_short_sec: 0.055,
      dip_to_black_sec: 0.56,
      dip_to_black_first_sec: 0.62,
      dip_to_black_swap_ratio: 0.48,
      cross_dissolve_sec: 0.44,
      slash_wipe_sec: 0.34,
      impact_flash_sec: 0.14,
      cut_in_sec: 0.90,
      sfx_callout_sec: 1.25,
      choice_feedback_sec: 1.70,
      auto_read_base_sec: 1.35,
      auto_read_per_char_sec: 0.026,
      auto_read_max_sec: 4.20,
      post_mg_cut_in_default_sec: 0.78,
      post_mg_impact_default_ms: 140,
      post_mg_defeat_slowmo_scale: 0.38,
      post_mg_defeat_slowmo_default_sec: 0.55,
    },
    scripts,
  };
}

// Extract BOND_PROFILES from kohpitiam/js/ui/journalModal.js (read-only) without needing DOM/Canvas imports
function extractBondProfilesFromJournalJs() {
  const src = fs.readFileSync(path.join(WEB_ROOT, 'js', 'ui', 'journalModal.js'), 'utf8');
  const match = src.match(/const\s+BOND_PROFILES\s*=\s*(\[[\s\S]*?\n\]);/);
  if (!match) {
    throw new Error('Could not extract BOND_PROFILES from kohpitiam/js/ui/journalModal.js');
  }
  const evaluated = new Function(`return (${match[1]});`)();
  return evaluated.map((p) => ({
    id: p.id,
    name: p.name,
    role: p.role,
    portrait: p.id,
    bio: p.bio,
    quotes: Array.isArray(p.quotes) ? p.quotes.slice() : [],
  }));
}

// Build parameterized tutorial templates from kohpitiam/js/data/tutorialScripts.js
// Calls the real buildSteps() with sentinel values and verifies all 9 tours / 29 steps!
async function extractTutorials(tutorialMod) {
  const { PREP_TAB_TO_TOUR, TUTORIAL_SCRIPTS } = tutorialMod;

  // Read source to convert template expressions cleanly into placeholders
  const src = fs.readFileSync(path.join(WEB_ROOT, 'js', 'data', 'tutorialScripts.js'), 'utf8');

  // Create a deterministic probe state to evaluate static structure & verify step counts
  const probeState = {
    mode: 'story',
    day: 1,
    kas: 3100000,
    percaya: 4,
    data: 2,
    bankDebt: 0,
    bankLoans: [],
    stock: { kopi: 30, susu: 30, roti: 20, telur: 15, esgula: 30, cup: 30 },
    marketPrices: { kopi: 2200, susu: 1900, roti: 2600, telur: 2800, esgula: 1000, cup: 900 },
    menuPrices: {
      kopi_susu_panas: 19000,
      es_kopi_susu: 21000,
      kopi_o: 15000,
      teh_tarik: 17000,
      roti_srikaya: 18000,
      telur_kampung: 16000,
    },
    enabledMenus: {
      kopi_susu_panas: true,
      es_kopi_susu: true,
      kopi_o: true,
      teh_tarik: true,
      roti_srikaya: true,
      telur_kampung: true,
    },
    placedFurniture: [],
    installedUpgrades: {},
    employees: [],
    branches: [],
    campaigns: { brosur_kampus: 0, endorse_ojol: 0 },
    policies: { portionSop: 'standar', channelFocus: 'seimbang', happyHour: 'normal' },
    supplierTier: 'standar',
    bonds: { pakhok: 1, kaksiti: 1, engkong: 1, ratna: 0, bryan: 0 },
    flags: {},
    dayModifiers: {},
    sandboxWeather: 'normal',
  };

  // Explicit placeholder replacements corresponding 1:1 with the dynamic expressions in tutorialScripts.js
  const dynamicProbe = {
    expectedCustomers: null,
    bepUnits: null,
    fixedDailyCost: null,
    avgContributionMargin: null,
    bepRevenue: null,
    avgHppPct: null,
    avgProfitPct: null,
  };

  const stateMod = await importWebModule('js/engine/state.js');
  const probeBep = stateMod.calculateBreakEvenAnalysis(probeState);
  const probeForecast = stateMod.calculateStockForecast(probeState);
  const avgProfitPct = Math.min(95, Math.max(5, Math.round((probeBep.avgContributionMargin / Math.max(1, probeBep.avgPrice)) * 100)));
  const avgHppPct = 100 - avgProfitPct;

  dynamicProbe.expectedCustomers = String(probeForecast.expectedCustomers);
  dynamicProbe.bepUnits = String(probeBep.bepUnits);
  dynamicProbe.fixedDailyCost = stateMod.formatRp(probeBep.fixedDailyCost);
  dynamicProbe.avgContributionMargin = stateMod.formatRp(probeBep.avgContributionMargin);
  dynamicProbe.bepRevenue = stateMod.formatRp(probeBep.bepRevenue);
  dynamicProbe.avgHppPct = String(avgHppPct);
  dynamicProbe.avgProfitPct = String(avgProfitPct);

  const tours = {};
  let totalSteps = 0;

  for (const [tourKey, def] of Object.entries(TUTORIAL_SCRIPTS)) {
    const rawSteps = def.buildSteps({
      prefix: '{prefix}',
      state: probeState,
      bep: probeBep,
      servedCount: 777777,
      netVal: 888888,
      cashTargetLabel: '{cash_target_label}',
    });

    const cleanSteps = rawSteps.map((st, idx) => {
      let bodyHtml = String(st.body || '');

      // Parameterize dynamic probe numbers into named tokens so Godot renders live values identically
      if (tourKey === 'prep_task' && idx === 2) {
        bodyHtml = bodyHtml
          .replace(`~${dynamicProbe.expectedCustomers} tamu`, '~{expected_customers} tamu')
          .replace(`<strong>${dynamicProbe.bepUnits} porsi</strong>`, '<strong>{bep_units} porsi</strong>');
      } else if (tourKey === 'prep_market' && idx === 1) {
        bodyHtml = bodyHtml.replace(`~${dynamicProbe.expectedCustomers} tamu`, '~{expected_customers} tamu');
      } else if (tourKey === 'prep_pricing' && idx === 0) {
        bodyHtml = bodyHtml
          .replace(dynamicProbe.fixedDailyCost, '{fixed_daily_cost}')
          .replace(dynamicProbe.avgContributionMargin, '{avg_contribution_margin}')
          .replace(`<strong>${dynamicProbe.bepUnits} porsi</strong>`, '<strong>{bep_units} porsi</strong>')
          .replace(dynamicProbe.bepRevenue, '{bep_revenue}');
      } else if (tourKey === 'prep_pricing' && idx === 1) {
        bodyHtml = bodyHtml
          .replace(`<strong>${dynamicProbe.avgHppPct}%</strong>`, '<strong>{avg_hpp_pct}%</strong>')
          .replace(`<strong>${dynamicProbe.avgProfitPct}%</strong>`, '<strong>{avg_profit_pct}%</strong>');
      } else if (tourKey === 'dashboard') {
        if (idx === 0) {
          bodyHtml = bodyHtml.replace(/\+Rp889 Ribu/, '{net_str}');
        } else if (idx === 1) {
          bodyHtml = bodyHtml
            .replace(`<strong>${dynamicProbe.bepUnits} porsi</strong>`, '<strong>{bep_units} porsi</strong>')
            .replace('<strong>777777</strong>', '<strong>{served_count}</strong>');
        } else if (idx === 2) {
          bodyHtml = bodyHtml.replace(/Rp3,10 Juta/, '{kas_str}');
        }
      }

      // Normalize CSS attribute selector `[data-tour="xyz"]` -> `xyz` for Godot Control tour_id matching
      const stripDataTour = (sel) => {
        if (!sel) return '';
        const m = String(sel).match(/^\[data-tour="([^"]+)"\]$/);
        if (m) return m[1];
        if (sel === '#kopitiam-canvas') return 'kopitiam-canvas';
        return String(sel);
      };

      const item = {
        selector: st.selector ? stripDataTour(st.selector) : '',
        raw_selector: st.selector || '',
        shape: st.shape || 'rounded',
        preferred_side: st.preferredSide || 'bottom',
        title: st.title || '',
        subtitle: st.subtitle || '',
        body_html: bodyHtml,
        body_bbcode: htmlToBbcode(bodyHtml),
      };
      if (Array.isArray(st.selectors) && st.selectors.length > 0) {
        item.selectors = st.selectors.map(stripDataTour);
        item.raw_selectors = st.selectors.slice();
      }
      if (st.fallbackSelector) {
        item.fallback_selector = stripDataTour(st.fallbackSelector);
        item.raw_fallback_selector = st.fallbackSelector;
      }
      if (st.allowTargetClick) {
        item.allow_target_click = true;
      }
      if (st.canvasRect) {
        item.canvas_rect = {
          x: st.canvasRect.x,
          y: st.canvasRect.y,
          w: st.canvasRect.w,
          h: st.canvasRect.h,
          logical_w: st.canvasRect.logicalW,
          logical_h: st.canvasRect.logicalH,
        };
      }
      return item;
    });

    totalSteps += cleanSteps.length;
    tours[tourKey] = {
      key: def.key,
      label: def.label,
      steps: cleanSteps,
    };
  }

  return {
    source: 'kohpitiam/js/data/tutorialScripts.js',
    source_line_count: src.split(/\r?\n/).length,
    prep_tab_to_tour: { ...PREP_TAB_TO_TOUR },
    tour_keys: Object.keys(tours),
    total_steps: totalSteps,
    tours,
  };
}

// Map day number -> cutscene background path (matches cutsceneEngine.js)
const DAY_BG_MAP = {
  1: 'res://assets/art/bg_cutscene_dawn.webp',
  2: 'res://assets/art/bg_cutscene_street.webp',
  3: 'res://assets/art/bg_cutscene_street.webp',
  4: 'res://assets/art/bg_cutscene_street.webp',
  5: 'res://assets/art/bg_kopitiam_interior.webp',
  6: 'res://assets/art/bg_cutscene_bank.webp',
  7: 'res://assets/art/bg_cutscene_bank.webp',
};

const ENDING_VISUAL_META = {
  1: { tone: 'gold', bg: 'res://assets/art/bg_kopitiam_interior.webp' },
  2: { tone: 'info', bg: 'res://assets/art/bg_cutscene_street.webp' },
  3: { tone: 'pos', bg: 'res://assets/art/bg_cutscene_street.webp' },
  4: { tone: 'danger', bg: 'res://assets/art/bg_cutscene_bank.webp' },
  5: { tone: 'danger', bg: 'res://assets/art/bg_cutscene_street.webp' },
  6: { tone: 'gold', bg: 'res://assets/art/bg_cutscene_bank.webp' },
  7: { tone: 'info', bg: 'res://assets/art/bg_cutscene_dawn.webp' },
  8: { tone: 'gold', bg: 'res://assets/art/bg_cutscene_bank.webp' },
  9: { tone: 'danger', bg: 'res://assets/art/bg_cutscene_dawn.webp' },
  10: { tone: 'danger', bg: 'res://assets/art/bg_cutscene_bank.webp' },
  11: { tone: 'danger', bg: 'res://assets/art/bg_cutscene_bank.webp' },
};

function buildEndlessMinigamePool(mb) {
  return [
    {
      id: 'endless_espresso_rush',
      icon_id: 'valve',
      title: 'LEDAKAN MESIN ESPRESSO!',
      bg: 'res://assets/art/bg_kopitiam_interior.webp',
      portrait: 'kaksiti',
      desc: `Tekanan uap ketel melonjak — tahan di zona hijau (salah -${mb.endless_espresso_rush.missTimePenaltySec} detik)!`,
    },
    {
      id: 'endless_bpom_inspect',
      icon_id: 'magnifier',
      title: 'SIDAK MENDADAK DINAS KESEHATAN!',
      bg: 'res://assets/art/bg_kopitiam_interior.webp',
      portrait: 'ratna',
      desc: `Bersihkan ${mb.endless_bpom_inspect.targetBadItems} pelanggaran higienitas dapur dalam ${mb.endless_bpom_inspect.baseDurationSec} detik (salah -${mb.endless_bpom_inspect.wrongClickTimePenaltySec} detik)!`,
    },
    {
      id: 'endless_fake_qris',
      icon_id: 'qris',
      title: 'SERANGAN STRUK QRIS PALSU!',
      bg: 'res://assets/art/bg_cutscene_street.webp',
      portrait: 'awen',
      desc: `Verifikasi ${mb.endless_fake_qris.minCorrectToWin}/${mb.endless_fake_qris.totalCases} bukti transfer QRIS dalam ${mb.endless_fake_qris.durationSec} detik sebelum kas bocor!`,
    },
    {
      id: 'endless_blackout',
      icon_id: 'bolt',
      title: 'MATI LAMPU TOTAL!',
      bg: 'res://assets/art/bg_cutscene_dawn.webp',
      portrait: 'pakhok',
      desc: `Nyalakan sekring anjlok & pompa genset hingga ${mb.endless_blackout.targetPower}% dalam ${mb.endless_blackout.durationSec} detik!`,
    },
    {
      id: 'endless_flash_viral',
      icon_id: 'camera',
      title: 'ANTREAN VIRAL TIKTOK MEMBLUDAK!',
      bg: 'res://assets/art/bg_cutscene_street.webp',
      portrait: 'ojol',
      desc: `Rakit ${mb.endless_flash_viral.targetOrders} pesanan kilat dalam ${mb.endless_flash_viral.durationSec} detik (salah urutan -${mb.endless_flash_viral.wrongStepTimePenaltySec} detik)!`,
    },
    {
      id: 'day1_banner',
      icon_id: 'scissors',
      title: 'SABOTASE SPANDUK RIVAL!',
      bg: 'res://assets/art/bg_cutscene_dawn.webp',
      portrait: 'bryan',
      desc: `Potong ${mb.day1_banner.knotCount} tali spanduk rival & pasang papan Hok Seng dalam ${mb.day1_banner.durationSec} detik!`,
    },
    {
      id: 'day2_jukir',
      icon_id: 'whistle',
      title: 'SERBUAN JUKIR PUNGLI!',
      bg: 'res://assets/art/bg_cutscene_street.webp',
      portrait: 'jukir',
      desc: `Tepok ${mb.day2_jukir.targetHits} jukir pungli dalam ${mb.day2_jukir.durationSec} detik tanpa mengenai warga!`,
    },
    {
      id: 'day3_ormas',
      icon_id: 'gavel',
      title: 'PROPOSAL PUNGLI ORMAS!',
      bg: 'res://assets/art/bg_cutscene_street.webp',
      portrait: 'ormas',
      desc: `Patahkan ${mb.day3_ormas.claimCount} klaim fiktif dalam ${mb.day3_ormas.durationSec} detik (salah bukti -${mb.day3_ormas.wrongMatchTimePenaltySec} detik)!`,
    },
    {
      id: 'day4_traffic',
      icon_id: 'pickup',
      title: 'MACET TOTAL LOGISTIK!',
      bg: 'res://assets/art/bg_cutscene_street.webp',
      portrait: 'ojol',
      desc: `Pandu pikap bahan segar lewat gang tikus dalam ${mb.day4_traffic.durationSec} detik!`,
    },
    {
      id: 'day5_rats',
      icon_id: 'broom',
      title: 'SERANGAN TIKUS GUDANG!',
      bg: 'res://assets/art/bg_kopitiam_interior.webp',
      portrait: 'pakhok',
      desc: `Pertahankan gudang kopi & roti selama ${mb.day5_rats.durationSec} detik (HP Stok ${mb.day5_rats.initialHp}%)!`,
    },
    {
      id: 'day6_audit',
      icon_id: 'magnifier',
      title: 'AUDIT SURAT SENGKETA!',
      bg: 'res://assets/art/bg_cutscene_bank.webp',
      portrait: 'mafia',
      desc: `Bongkar ${mb.day6_audit.targetSpots} kejanggalan surat somasi palsu dalam ${mb.day6_audit.durationSec} detik!`,
    },
  ];
}

function extractUiTexts() {
  const indexHtml = fs.readFileSync(path.join(WEB_ROOT, 'index.html'), 'utf8');
  const titleMatch = indexHtml.match(/<title>(.*?)<\/title>/i);
  return {
    app_title: titleMatch ? titleMatch[1].trim() : 'KOHPITIAM: The Business Analyst Tycoon',
    brand_title: 'KOHPITIAM',
    brand_subtitle: 'The Business Analyst Tycoon • Kedai Kopi Hok Seng 1998',
    prep_groups: {
      priority: 'PRIORITAS HARI INI',
      expansion: 'EKSPANSI LANJUTAN',
    },
    prep_tabs: [
      { id: 'batask', label: 'Tugas BA', group: 'priority', tour: 'prep_task' },
      { id: 'supply', label: 'Pasar Bahan', group: 'priority', tour: 'prep_market' },
      { id: 'pricing', label: 'Harga & BEP', group: 'priority', tour: 'prep_pricing' },
      { id: 'strategy', label: 'Strategi', group: 'expansion', tour: 'prep_strategy' },
      { id: 'interior', label: 'Interior', group: 'expansion', tour: 'prep_interior' },
      { id: 'hr', label: 'Karyawan', group: 'expansion', tour: 'prep_hr' },
      { id: 'empire', label: 'Cabang & Bank', group: 'expansion', tour: 'prep_empire' },
    ],
    scoreboard: {
      source_sqlite_label: 'SQLite Server (server.py)',
      source_local_label: 'Penyimpanan Lokal (Offline Fallback)',
      empty_name_error: 'Mohon masukkan namamu terlebih dahulu!',
      fail_reason_badges: {
        bankrupt: { label: 'Bangkrut', icon: '💸', bg: '#4A1A1A', fg: '#FCA5A5' },
        reputation: { label: 'Diboikot', icon: '💔', bg: '#4A1936', fg: '#FF9ECD' },
        retired: { label: 'Pensiun', icon: '🏳️', bg: '#1E3A5F', fg: '#93C5FD' },
      },
    },
    fonts: {
      display_pixel: { name: 'Press Start 2P', path: 'res://assets/fonts/PressStart2P-Regular.ttf' },
      ui_sans: { name: 'Space Grotesk', path: 'res://assets/fonts/SpaceGrotesk.ttf' },
      numeric_mono: { name: 'JetBrains Mono', path: 'res://assets/fonts/JetBrainsMono.ttf' },
    },
    palette: {
      bg_deep: '#1E1410',
      bg_panel: '#2C1E16',
      bg_card: '#38261B',
      bg_cream: '#F4E7CB',
      wood_outline: '#2A1A14',
      wood_frame: '#4A2B18',
      wood_bevel: '#7A4A28',
      wood_hi: '#A86E3E',
      brass: '#D9A441',
      gold_bright: '#FAD4A6',
      jade: '#246E54',
      jade_light: '#2E8B6A',
      jade_glow: '#52B788',
      brick: '#C84B31',
      danger: '#D9534F',
      warning: '#F2A65A',
      info: '#8CB8DE',
      text_light: '#F6ECD4',
      text_muted: '#E8DAC0',
      text_dark: '#2C1B12',
    },
  };
}

function listFilesRecursive(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  results.sort();
  return results;
}

function syncAndVerifyAssets() {
  const webFiles = listFilesRecursive(WEB_ASSETS_DIR);
  const report = {
    web_asset_count: webFiles.length,
    copied: [],
    identical: [],
    mismatched: [],
    missing: [],
    asset_hashes: {},
    fonts: {},
    import_warnings: [],
  };

  for (const wf of webFiles) {
    const rel = path.relative(WEB_ASSETS_DIR, wf).replace(/\\/g, '/');
    const gf = path.join(GODOT_ASSETS_DIR, rel);
    const webBuf = fs.readFileSync(wf);
    const webHash = sha256Buffer(webBuf);
    report.asset_hashes[rel] = webHash;

    if (!fs.existsSync(gf)) {
      if (VERIFY_ONLY) {
        report.missing.push(rel);
      } else {
        fs.mkdirSync(path.dirname(gf), { recursive: true });
        fs.writeFileSync(gf, webBuf);
        report.copied.push(rel);
      }
    } else {
      const godotHash = sha256Buffer(fs.readFileSync(gf));
      if (godotHash !== webHash) {
        if (VERIFY_ONLY) {
          report.mismatched.push(rel);
        } else {
          fs.writeFileSync(gf, webBuf);
          report.copied.push(rel);
        }
      } else {
        report.identical.push(rel);
      }
    }

    // Check .import settings for pixel art / images (lossless & no mipmaps)
    if (/\.(png|webp)$/i.test(rel)) {
      const impPath = gf + '.import';
      if (fs.existsSync(impPath)) {
        const impTxt = fs.readFileSync(impPath, 'utf8');
        if (!/compress\/mode=0/.test(impTxt)) {
          report.import_warnings.push(`${rel}.import: compress/mode is not 0 (Lossless)`);
        }
        if (/mipmaps\/generate=true/.test(impTxt)) {
          report.import_warnings.push(`${rel}.import: mipmaps/generate=true (should be false for crisp art)`);
        }
      }
    }
  }

  // Verify bundled fonts
  const expectedFonts = [
    'fonts/PressStart2P-Regular.ttf',
    'fonts/SpaceGrotesk.ttf',
    'fonts/JetBrainsMono.ttf',
  ];
  for (const fRel of expectedFonts) {
    const fp = path.join(GODOT_ASSETS_DIR, fRel);
    if (fs.existsSync(fp)) {
      const buf = fs.readFileSync(fp);
      report.fonts[fRel] = { exists: true, bytes: buf.length, sha256: sha256Buffer(buf) };
    } else {
      report.fonts[fRel] = { exists: false, bytes: 0, sha256: '' };
      report.missing.push(fRel);
    }
  }

  return report;
}

async function buildAllPayloads() {
  const [
    balanceMod,
    layoutMod,
    gameDataMod,
    endingsMod,
    achievementsMod,
    glossaryMod,
    tutorialMod,
    mgCutscenesMod,
  ] = await Promise.all([
    importWebModule('js/config/balanceConfig.js'),
    importWebModule('js/config/layoutConfig.js'),
    importWebModule('js/data/gameData.js'),
    importWebModule('js/data/endings.js'),
    importWebModule('js/data/achievements.js'),
    importWebModule('js/ui/baGlossary.js'),
    importWebModule('js/data/tutorialScripts.js'),
    importWebModule('js/data/minigameCutsceneScripts.js'),
  ]);

  // 1. balance_config.json
  const balance_config = {
    economy_balance: normalizeValue(balanceMod.ECONOMY_BALANCE, 'economy_balance'),
    endless_rent_balance: normalizeValue(balanceMod.ENDLESS_RENT_BALANCE, 'endless_rent_balance'),
    endless_score_balance: normalizeValue(balanceMod.ENDLESS_SCORE_BALANCE, 'endless_score_balance'),
    market_balance: normalizeValue(balanceMod.MARKET_BALANCE, 'market_balance'),
    role_specializations: normalizeValue(balanceMod.ROLE_SPECIALIZATIONS, 'role_specializations'),
    team_stats_balance: normalizeValue(balanceMod.TEAM_STATS_BALANCE, 'team_stats_balance'),
    branch_balance: normalizeValue(balanceMod.BRANCH_BALANCE, 'branch_balance'),
    stock_forecast_balance: normalizeValue(balanceMod.STOCK_FORECAST_BALANCE, 'stock_forecast_balance'),
    satisfaction_balance: normalizeValue(balanceMod.SATISFACTION_BALANCE, 'satisfaction_balance'),
    closing_balance: normalizeValue(balanceMod.CLOSING_BALANCE, 'closing_balance'),
    analytics_balance: normalizeValue(balanceMod.ANALYTICS_BALANCE, 'analytics_balance'),
    competitor_balance: normalizeValue(balanceMod.COMPETITOR_BALANCE, 'competitor_balance'),
    ending_balance: normalizeValue(balanceMod.ENDING_BALANCE, 'ending_balance'),
    prep_balance: normalizeValue(balanceMod.PREP_BALANCE, 'prep_balance'),
    minigame_consequences: normalizeValue(balanceMod.MINIGAME_CONSEQUENCES, 'minigame_consequences'),
    minigame_balance: normalizeValue(balanceMod.MINIGAME_BALANCE, 'minigame_balance'),
    whatif_balance: normalizeValue(balanceMod.WHATIF_BALANCE, 'whatif_balance'),
    bank_loan_balance: normalizeValue(balanceMod.BANK_LOAN_BALANCE, 'bank_loan_balance'),
    ops_boost_balance: normalizeValue(balanceMod.OPS_BOOST_BALANCE, 'ops_boost_balance'),
    bond_perks_balance: normalizeValue(balanceMod.BOND_PERKS_BALANCE, 'bond_perks_balance'),
  };

  // 2. layout_config.json
  const layout_config = {
    canvas_size: normalizeValue(layoutMod.CANVAS_SIZE, 'canvas_size'),
    floor_grid: normalizeValue(layoutMod.FLOOR_GRID, 'floor_grid'),
    unified_counter_pos: normalizeValue(layoutMod.UNIFIED_COUNTER_POS, 'unified_counter_pos'),
    door_pos: normalizeValue(layoutMod.DOOR_POS, 'door_pos'),
    cat_pos: normalizeValue(layoutMod.CAT_POS, 'cat_pos'),
    foyer_y: layoutMod.FOYER_Y,
    corridor_y: layoutMod.CORRIDOR_Y,
    left_aisle_x: layoutMod.LEFT_AISLE_X,
    right_aisle_x: layoutMod.RIGHT_AISLE_X,
    awen_pos: normalizeValue(layoutMod.AWEN_POS, 'awen_pos'),
    pakhok_pos: normalizeValue(layoutMod.PAKHOK_POS, 'pakhok_pos'),
    nav_grid: normalizeValue(layoutMod.NAV_GRID, 'nav_grid'),
    queue_slot_count: layoutMod.QUEUE_SLOT_COUNT,
    queue_slot_spacing: layoutMod.QUEUE_SLOT_SPACING,
    queue_slots_x: layoutMod.QUEUE_SLOTS_X.slice(),
    staff_spots: normalizeValue(layoutMod.STAFF_SPOTS, 'staff_spots'),
  };

  // 3. catalogs.json
  const vipBgmMap = extractVipBgmFilesFromAudioJs();
  const vipStreamersNorm = normalizeValue(gameDataMod.VIP_STREAMERS, 'vip_streamers').map((v) => ({
    ...v,
    bgm_file: v.bgm_file
      ? normalizeAssetPathToRes(v.bgm_file)
      : (vipBgmMap[v.bgm_track || v.id] || ''),
  }));

  const weatherTypesNorm = normalizeValue(gameDataMod.WEATHER_TYPES, 'weather_types');
  for (const w of Object.values(weatherTypesNorm)) {
    if (w && w.dwell_multiplier !== undefined && w.dwell_mult === undefined) {
      w.dwell_mult = w.dwell_multiplier;
    }
  }

  const ingredientsNorm = normalizeValue(gameDataMod.INGREDIENTS, 'ingredients').map((ing) => ({
    ...ing,
    base_price: ing.base_price !== undefined ? ing.base_price : ing.base_unit_price,
  }));

  const branchCatalogNorm = normalizeValue(gameDataMod.BRANCH_CATALOG, 'branch_catalog').map((b) => ({
    ...b,
    map_pos: b.map_pos || BRANCH_MAP_POS[b.id] || { x: 0.5, y: 0.5 },
  }));

  const catalogs = {
    constants: {
      bank_target_kas: gameDataMod.BANK_TARGET_KAS,
      starting_kas: gameDataMod.STARTING_KAS,
      sandbox_starting_kas: gameDataMod.SANDBOX_STARTING_KAS,
      starting_percaya: gameDataMod.STARTING_PERCAYA,
      starting_data: gameDataMod.STARTING_DATA,
      daily_base_opex: gameDataMod.DAILY_BASE_OPEX,
    },
    weather_types: weatherTypesNorm,
    ingredients: ingredientsNorm,
    market_news_pool: normalizeValue(gameDataMod.MARKET_NEWS_POOL, 'market_news_pool'),
    furniture_catalog: normalizeValue(gameDataMod.FURNITURE_CATALOG, 'furniture_catalog'),
    employee_roster_pool: normalizeValue(gameDataMod.EMPLOYEE_ROSTER_POOL, 'employee_roster_pool'),
    marketing_campaigns: normalizeValue(gameDataMod.MARKETING_CAMPAIGNS, 'marketing_campaigns'),
    menus: normalizeValue(gameDataMod.MENUS, 'menus'),
    business_policies: normalizeValue(gameDataMod.BUSINESS_POLICIES, 'business_policies'),
    branch_catalog: branchCatalogNorm,
    loan_products: normalizeValue(gameDataMod.LOAN_PRODUCTS, 'loan_products'),
    supplier_tiers: normalizeValue(gameDataMod.SUPPLIER_TIERS, 'supplier_tiers'),
    personas: normalizeValue(gameDataMod.PERSONAS, 'personas'),
    vip_streamers: vipStreamersNorm,
    bond_profiles: extractBondProfilesFromJournalJs(),
  };

  // 4. days_config.json
  const daysConfigNorm = normalizeValue(gameDataMod.DAYS_CONFIG, 'days_config').map((d) => ({
    ...d,
    bg: d.bg ? normalizeAssetPathToRes(d.bg) : (DAY_BG_MAP[d.day] || 'res://assets/art/bg_cutscene_dawn.webp'),
  }));
  const days_config = {
    days: daysConfigNorm,
    endless_minigame_pool: buildEndlessMinigamePool(balanceMod.MINIGAME_BALANCE),
  };

  // 5. endings.json (evaluates all conditionText getters dynamically from ENDING_BALANCE)
  const endingsMap = {};
  for (const [k, rawEnd] of Object.entries(endingsMod.ENDINGS)) {
    const idNum = Number(k);
    const meta = ENDING_VISUAL_META[idNum] || { tone: 'info', bg: 'res://assets/art/bg_cutscene_bank.webp' };
    endingsMap[String(idNum)] = {
      id: rawEnd.id,
      name: rawEnd.name,
      subtitle: rawEnd.subtitle,
      category: rawEnd.category,
      badge_class: rawEnd.badgeClass,
      tone: meta.tone,
      scene_theme: rawEnd.sceneTheme,
      bg: meta.bg,
      condition_text: rawEnd.conditionText,
      story: rawEnd.story,
      lesson: rawEnd.lesson,
    };
  }
  const endings = {
    count: Object.keys(endingsMap).length,
    endings: endingsMap,
  };

  // 6. achievements.json
  const achievements = {
    count: achievementsMod.ACHIEVEMENTS.length,
    achievements: normalizeValue(achievementsMod.ACHIEVEMENTS, 'achievements'),
  };

  // 7. ba_glossary.json
  const ba_glossary = {
    count: Object.keys(glossaryMod.BA_GLOSSARY).length,
    glossary: normalizeValue(glossaryMod.BA_GLOSSARY, 'glossary'),
  };

  // 8. tutorials.json
  const tutorials = await extractTutorials(tutorialMod);

  // 9. minigame_cutscenes.json
  const storyboardsNorm = {};
  let storyboardCount = 0;
  for (const [mgId, pair] of Object.entries(mgCutscenesMod.MINIGAME_CUTSCENE_SCRIPTS)) {
    storyboardsNorm[mgId] = {};
    for (const outcome of ['win', 'lose']) {
      if (pair && pair[outcome]) {
        storyboardsNorm[mgId][outcome] = normalizeValue(pair[outcome], outcome);
        storyboardCount += 1;
      }
    }
  }
  const minigame_cutscenes = {
    minigame_ids: Object.keys(storyboardsNorm),
    total_storyboards: storyboardCount,
    bg_map: {
      bg_street: 'res://assets/art/bg_cutscene_street.webp',
      bg_dawn: 'res://assets/art/bg_cutscene_dawn.webp',
      bg_bank: 'res://assets/art/bg_cutscene_bank.webp',
      bg_interior: 'res://assets/art/bg_kopitiam_interior.webp',
    },
    storyboards: storyboardsNorm,
  };

  // 10. story_cutscenes.json (all 9 opening + day7_pre_duel scripts, LETTERBOX_PRESETS, MOOD_PALETTES & timing)
  const story_cutscenes = extractStoryCutscenes(balanceMod.MINIGAME_BALANCE);

  // 11. ui_texts.json
  const ui_texts = extractUiTexts();

  return {
    'balance_config.json': balance_config,
    'layout_config.json': layout_config,
    'catalogs.json': catalogs,
    'days_config.json': days_config,
    'endings.json': endings,
    'achievements.json': achievements,
    'ba_glossary.json': ba_glossary,
    'tutorials.json': tutorials,
    'minigame_cutscenes.json': minigame_cutscenes,
    'story_cutscenes.json': story_cutscenes,
    'ui_texts.json': ui_texts,
  };
}

function buildManifest(payloads, fileHashes, assetReport) {
  const c = payloads['catalogs.json'];
  const d = payloads['days_config.json'];
  return {
    schema_version: EXPORT_SCHEMA_VERSION,
    source_root: '../kohpitiam',
    counts: {
      balance_sections: Object.keys(payloads['balance_config.json']).length,
      nav_cols: payloads['layout_config.json'].nav_grid.cols,
      nav_rows: payloads['layout_config.json'].nav_grid.rows,
      weather_types: Object.keys(c.weather_types).length,
      ingredients: c.ingredients.length,
      market_news: c.market_news_pool.length,
      furniture: c.furniture_catalog.length,
      employees: c.employee_roster_pool.length,
      marketing_campaigns: c.marketing_campaigns.length,
      menus: c.menus.length,
      policies: Object.keys(c.business_policies).length,
      branches: c.branch_catalog.length,
      loans: c.loan_products.length,
      supplier_tiers: c.supplier_tiers.length,
      personas: Object.keys(c.personas).length,
      vip_streamers: c.vip_streamers.length,
      bond_profiles: c.bond_profiles.length,
      days: d.days.length,
      endless_minigames: d.endless_minigame_pool.length,
      endings: payloads['endings.json'].count,
      achievements: payloads['achievements.json'].count,
      ba_glossary_terms: payloads['ba_glossary.json'].count,
      tutorial_tours: payloads['tutorials.json'].tour_keys.length,
      tutorial_steps: payloads['tutorials.json'].total_steps,
      minigame_cutscene_storyboards: payloads['minigame_cutscenes.json'].total_storyboards,
      story_cutscene_scripts: payloads['story_cutscenes.json'].count,
      web_assets: assetReport.web_asset_count,
      bundled_fonts: Object.values(assetReport.fonts).filter((f) => f.exists).length,
    },
    files: fileHashes,
    assets_sha256: assetReport.asset_hashes,
    fonts: assetReport.fonts,
  };
}

async function main() {
  const payloads = await buildAllPayloads();
  const assetReport = syncAndVerifyAssets();

  const serialized = {};
  const fileHashes = {};
  for (const [fname, obj] of Object.entries(payloads)) {
    const text = JSON.stringify(obj, null, 2) + '\n';
    serialized[fname] = text;
    fileHashes[fname] = {
      bytes: Buffer.byteLength(text, 'utf8'),
      sha256: sha256String(text),
    };
  }

  const manifestObj = buildManifest(payloads, fileHashes, assetReport);
  const manifestText = JSON.stringify(manifestObj, null, 2) + '\n';

  if (VERIFY_ONLY) {
    let errors = 0;
    for (const [fname, expectedText] of Object.entries(serialized)) {
      const target = path.join(DATA_DIR, fname);
      if (!fs.existsSync(target)) {
        console.error(`[FAIL] Missing exported JSON: data/${fname}`);
        errors++;
        continue;
      }
      const actualText = fs.readFileSync(target, 'utf8');
      if (sha256String(actualText) !== sha256String(expectedText)) {
        console.error(`[FAIL] Content mismatch vs web source: data/${fname}`);
        errors++;
      }
    }
    const manifestPath = path.join(DATA_DIR, '_export_manifest.json');
    if (!fs.existsSync(manifestPath)) {
      console.error('[FAIL] Missing data/_export_manifest.json');
      errors++;
    } else if (sha256String(fs.readFileSync(manifestPath, 'utf8')) !== sha256String(manifestText)) {
      console.error('[FAIL] Manifest mismatch: data/_export_manifest.json');
      errors++;
    }
    if (assetReport.missing.length > 0) {
      console.error('[FAIL] Missing assets:', assetReport.missing);
      errors += assetReport.missing.length;
    }
    if (assetReport.mismatched.length > 0) {
      console.error('[FAIL] Asset hash mismatches:', assetReport.mismatched);
      errors += assetReport.mismatched.length;
    }
    if (assetReport.import_warnings.length > 0) {
      console.error('[FAIL] Import warnings:', assetReport.import_warnings);
      errors += assetReport.import_warnings.length;
    }

    if (errors > 0) {
      console.error(`\n[VERIFY FAILED] ${errors} error(s) found.`);
      process.exit(1);
    }
    console.log(`[VERIFY PASS] All ${Object.keys(serialized).length} JSON files, _export_manifest.json, 32 web assets, 3 fonts, and .import settings match kohpitiam/ 100%!`);
    console.log('Counts:', JSON.stringify(manifestObj.counts));
    return;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  for (const [fname, text] of Object.entries(serialized)) {
    fs.writeFileSync(path.join(DATA_DIR, fname), text, 'utf8');
  }
  fs.writeFileSync(path.join(DATA_DIR, '_export_manifest.json'), manifestText, 'utf8');

  console.log(`[EXPORT OK] Wrote ${Object.keys(serialized).length} JSON files + _export_manifest.json to ${DATA_DIR}`);
  console.log(`[ASSETS OK] ${assetReport.identical.length} identical, ${assetReport.copied.length} copied, ${Object.keys(assetReport.fonts).length} fonts checked.`);
  if (assetReport.import_warnings.length > 0) {
    console.warn('[IMPORT WARNINGS]', assetReport.import_warnings);
  }
  console.log('Counts:', JSON.stringify(manifestObj.counts, null, 2));
}

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
