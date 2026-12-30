// KOHPITIAM — 32-Bit Hi-Bit Asset Manager, Painterly Chibi Sprites & Studio Portraits

const ART_BASE = './assets/art';

const IMAGE_MANIFEST = {
  bg_interior: `${ART_BASE}/bg_kopitiam_interior.webp`,
  bg_street: `${ART_BASE}/bg_cutscene_street.webp`,
  bg_dawn: `${ART_BASE}/bg_cutscene_dawn.webp`,
  bg_bank: `${ART_BASE}/bg_cutscene_bank.webp`,
  portrait_awen: `${ART_BASE}/portrait_awen.webp`,
  portrait_pakhok: `${ART_BASE}/portrait_pakhok.webp`,
  portrait_kaksiti: `${ART_BASE}/portrait_kaksiti.webp`,
  portrait_bryan: `${ART_BASE}/portrait_bryan.webp`,
  portrait_ratna: `${ART_BASE}/portrait_ratna.webp`,
  portrait_engkong: `${ART_BASE}/portrait_engkong.webp`,
  portrait_jukir: `${ART_BASE}/portrait_jukir.webp`,
  portrait_ormas: `${ART_BASE}/portrait_ormas.webp`,
  portrait_mafia: `${ART_BASE}/portrait_mafia.webp`,
  portrait_darto: `${ART_BASE}/portrait_darto.webp`,
  portrait_ojol: `${ART_BASE}/portrait_ojol.webp`
};

// Graceful fallback mapping for optional HR employee portraits until custom portrait_<id>.webp files are added
export const PORTRAIT_FALLBACK_MAP = {
  budi_magang: 'awen',
  rina_kasir: 'ratna',
  joko_roaster: 'darto',
  dinda_pelayan: 'kaksiti',
  udin_logistik: 'ojol',
  cici_mei: 'ratna'
};

export const EMOTION_LIST = ['neutral', 'happy', 'angry', 'shock', 'sad', 'smug'];

export function normalizeEmotion(emotion = 'neutral') {
  const key = String(emotion || 'neutral').toLowerCase().trim();
  if (EMOTION_LIST.includes(key)) return key;
  if (key === 'worried' || key === 'gloom' || key === 'tired' || key === 'despair') return 'sad';
  if (key === 'surprised' || key === 'panic' || key === 'sweat') return 'shock';
  if (key === 'determined' || key === 'serious' || key === 'calm') return 'neutral';
  if (key === 'proud') return 'happy';
  if (key === 'smirk') return 'smug';
  if (key === 'furious' || key === 'mad') return 'angry';
  return 'neutral';
}

export const LOADED_ART = {};
export const LOADED_LAYERS = {}; // { [sceneId]: { sky?: Image, mid?: Image, fg?: Image } }
export const LOADED_KEY_CGS = {}; // { [cgId]: Image }
export const LOADED_PORTRAIT_SHEETS = {}; // { [charId]: { img, cols, rows, emotions } }
export const LOADED_PORTRAIT_STATES = {}; // { [charId]: { [emotion]: Image } }

function loadImageSrc(src) {
  if (!src || typeof Image === 'undefined') return null;
  const img = new Image();
  img.src = src;
  return img;
}

function loadArtEntry(key, src) {
  if (!key || !src) return false;
  const existing = LOADED_ART[key];
  if (IMAGE_MANIFEST[key] === src && existing) return false;
  IMAGE_MANIFEST[key] = src;
  if (typeof Image !== 'undefined') {
    LOADED_ART[key] = loadImageSrc(src);
  }
  return true;
}

export function registerManifestArt(artData) {
  const stats = {
    backgrounds: 0,
    portraits: 0,
    layers: 0,
    keyCgs: 0,
    portraitSheets: 0,
    portraitStates: 0,
    minigames: 0
  };
  if (!artData || typeof artData !== 'object') return stats;

  for (const [bgKey, src] of Object.entries(artData.backgrounds || {})) {
    if (typeof src === 'string' && src && loadArtEntry(bgKey, src)) {
      stats.backgrounds++;
    }
  }

  for (const [charId, src] of Object.entries(artData.portraits || {})) {
    if (typeof src !== 'string' || !src) continue;
    const artKey = charId.startsWith('portrait_') ? charId : `portrait_${charId}`;
    if (loadArtEntry(artKey, src)) {
      stats.portraits++;
    }
  }

  // Optional 3-layer cutscene parallax sets: art.layers[sceneId] = { sky?, mid?, fg? }
  for (const [sceneId, layerSet] of Object.entries(artData.layers || {})) {
    if (!layerSet || typeof layerSet !== 'object') continue;
    if (!LOADED_LAYERS[sceneId]) LOADED_LAYERS[sceneId] = {};
    for (const slot of ['sky', 'mid', 'fg']) {
      const src = layerSet[slot];
      if (typeof src !== 'string' || !src) continue;
      if (LOADED_LAYERS[sceneId][`${slot}Src`] === src) continue;
      LOADED_LAYERS[sceneId][`${slot}Src`] = src;
      LOADED_LAYERS[sceneId][slot] = loadImageSrc(src);
      stats.layers++;
    }
  }

  // Optional full-screen Key CG illustrations: art.keyCgs[cgId] (and art.minigameCgs[cgId]) = './assets/art/cg/...'
  const allKeyCgs = { ...(artData.keyCgs || {}), ...(artData.minigameCgs || {}) };
  for (const [cgId, src] of Object.entries(allKeyCgs)) {
    if (typeof src !== 'string' || !src) continue;
    if (LOADED_KEY_CGS[cgId]?.srcPath === src) continue;
    LOADED_KEY_CGS[cgId] = { srcPath: src, img: loadImageSrc(src) };
    stats.keyCgs++;
  }

  // Optional 4x6 multi-state portrait sheets: art.portraitSheets[charId] = { src, cols?, rows?, emotions? }
  for (const [charId, meta] of Object.entries(artData.portraitSheets || {})) {
    const src = typeof meta === 'string' ? meta : meta?.src;
    if (typeof src !== 'string' || !src) continue;
    if (LOADED_PORTRAIT_SHEETS[charId]?.srcPath === src) continue;
    LOADED_PORTRAIT_SHEETS[charId] = {
      srcPath: src,
      img: loadImageSrc(src),
      cols: Number(meta?.cols) || 4,
      rows: Number(meta?.rows) || 6,
      emotions: Array.isArray(meta?.emotions) && meta.emotions.length > 0 ? meta.emotions : EMOTION_LIST
    };
    stats.portraitSheets++;
  }

  // Optional per-expression standalone portrait files: art.portraitStates[charId][emotion] = src
  for (const [charId, emoMap] of Object.entries(artData.portraitStates || {})) {
    if (!emoMap || typeof emoMap !== 'object') continue;
    if (!LOADED_PORTRAIT_STATES[charId]) LOADED_PORTRAIT_STATES[charId] = {};
    for (const [emo, src] of Object.entries(emoMap)) {
      if (typeof src !== 'string' || !src) continue;
      const key = emo.toLowerCase();
      if (LOADED_PORTRAIT_STATES[charId][key]?.srcPath === src) continue;
      LOADED_PORTRAIT_STATES[charId][key] = { srcPath: src, img: loadImageSrc(src) };
      stats.portraitStates++;
    }
  }

  // Optional per-minigame custom pixel art slots: art.minigames[mgId][slot] = './assets/art/minigames/<mgId>/<file>'
  for (const [mgId, slotMap] of Object.entries(artData.minigames || {})) {
    if (!slotMap || typeof slotMap !== 'object') continue;
    for (const [slot, src] of Object.entries(slotMap)) {
      if (typeof src !== 'string' || !src) continue;
      if (loadArtEntry(`mg_${mgId}_${slot}`, src)) {
        stats.minigames++;
      }
    }
  }

  return stats;
}

export function getMinigameArtImage(mgId, slot) {
  return getArtImage(`mg_${mgId}_${slot}`);
}

export function getSceneLayers(sceneId) {
  const entry = LOADED_LAYERS[sceneId];
  if (!entry) return { sky: null, mid: null, fg: null };
  const ready = (img) => (img && img.complete && img.naturalWidth > 0 ? img : null);
  return {
    sky: ready(entry.sky),
    mid: ready(entry.mid),
    fg: ready(entry.fg)
  };
}

export function getKeyCgImage(cgId) {
  if (!cgId) return null;
  const entry = LOADED_KEY_CGS[cgId];
  if (entry?.img && entry.img.complete && entry.img.naturalWidth > 0) return entry.img;
  return null;
}

export function getPortraitSheet(charId) {
  const entry = LOADED_PORTRAIT_SHEETS[charId];
  if (entry?.img && entry.img.complete && entry.img.naturalWidth > 0) return entry;
  return null;
}

export function getPortraitStateImage(charId, emotion = 'neutral') {
  const map = LOADED_PORTRAIT_STATES[charId];
  if (!map) return null;
  const raw = String(emotion || 'neutral').toLowerCase();
  const norm = normalizeEmotion(raw);
  const cand = map[raw] || map[norm] || map.neutral;
  if (cand?.img && cand.img.complete && cand.img.naturalWidth > 0) return cand.img;
  return null;
}

function preloadArt() {
  if (typeof Image === 'undefined') return;
  for (const [key, src] of Object.entries(IMAGE_MANIFEST)) {
    const img = new Image();
    img.src = src;
    LOADED_ART[key] = img;
  }
}
preloadArt();

const VIP_PORTRAIT_CACHE = {};

function bakeVipStreamerPortrait(vipId) {
  if (VIP_PORTRAIT_CACHE[vipId]) return VIP_PORTRAIT_CACHE[vipId];
  const cfg = {
    vip_windah: { bg1: '#5E2424', bg2: '#241414', accent: '#E85D5D', shirt: '#343642', trim: '#E85D5D', skin: '#EAB991', hair: '#2A1A14', glasses: false, shades: false, headphones: false, beanie: false, cap: false, mustache: false },
    vip_miawaug: { bg1: '#6E2239', bg2: '#24141A', accent: '#F0718A', shirt: '#8C2D46', trim: '#FAD4A6', skin: '#ECC09A', hair: '#3B241A', glasses: false, shades: false, headphones: true, beanie: false, cap: false, mustache: false },
    vip_deankt: { bg1: '#6E451E', bg2: '#241710', accent: '#F5B841', shirt: '#2E3A4D', trim: '#F5B841', skin: '#E0AE86', hair: '#2A1A14', glasses: true, shades: false, headphones: false, beanie: false, cap: false, mustache: true },
    vip_luthfi: { bg1: '#264173', bg2: '#182238', accent: '#8CB8DE', shirt: '#3B376E', trim: '#8CB8DE', skin: '#ECC09C', hair: '#2A1A14', glasses: true, shades: false, headphones: false, beanie: false, cap: false, mustache: false },
    vip_tara: { bg1: '#732626', bg2: '#241412', accent: '#F5B841', shirt: '#A83232', trim: '#F5B841', skin: '#DFAC84', hair: '#2A1A14', glasses: false, shades: false, headphones: false, beanie: false, cap: true, mustache: false },
    vip_arap: { bg1: '#4A2C6B', bg2: '#1D1D2E', accent: '#D94E8A', shirt: '#262432', trim: '#D94E8A', skin: '#E4B38C', hair: '#221C26', glasses: false, shades: true, headphones: false, beanie: true, cap: false, mustache: false }
  }[vipId];
  if (!cfg || typeof document === 'undefined') return null;

  // Bake on true 64x64 virtual pixel grid -> upscale 2x nearest-neighbor to 128x128!
  const { c: pCanvas, ctx: p } = createHiResCanvas(64, 64);
  const px = (x, y, w, h, col) => {
    p.fillStyle = col;
    p.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const out = '#2A1A14';

  // Cozy banded pixel background
  px(0, 0, 64, 64, cfg.bg2);
  px(2, 2, 60, 42, cfg.bg1);
  px(4, 34, 56, 4, cfg.accent);
  p.fillStyle = 'rgba(255, 241, 201, 0.14)';
  p.fillRect(0, 40, 64, 3);

  // Shoulders & streetwear jacket (chunky pixel chibi bust)
  px(10, 44, 44, 20, out);
  px(12, 46, 40, 18, cfg.shirt);
  px(24, 46, 16, 10, '#F4E7CB');
  px(24, 46, 2, 10, cfg.trim);
  px(38, 46, 2, 10, cfg.trim);
  px(28, 48, 8, 6, cfg.trim);

  if (cfg.headphones) {
    px(18, 44, 6, 10, out);
    px(19, 45, 4, 8, '#C93B3B');
    px(40, 44, 6, 10, out);
    px(41, 45, 4, 8, '#C93B3B');
  }

  // Neck
  px(26, 38, 12, 8, out);
  px(28, 39, 8, 7, '#C48A62');

  // Back hair & face
  px(16, 12, 32, 28, out);
  px(18, 14, 28, 24, cfg.hair);
  px(20, 18, 24, 22, out);
  px(21, 19, 22, 19, cfg.skin);
  px(21, 20, 3, 16, 'rgba(165, 92, 54, 0.25)'); // warm cheek shadow

  // Expressive pixel eyes
  px(24, 26, 4, 4, '#FFF8E8');
  px(25, 27, 3, 3, out);
  px(25, 27, 1, 1, '#FFF8E8');
  px(36, 26, 4, 4, '#FFF8E8');
  px(36, 27, 3, 3, out);
  px(36, 27, 1, 1, '#FFF8E8');
  // Eyebrows
  px(23, 23, 6, 2, out);
  px(35, 23, 6, 2, out);

  if (cfg.shades) {
    px(22, 24, 9, 6, out);
    px(23, 25, 7, 4, '#1D1D2E');
    px(24, 25, 3, 2, cfg.accent);
    px(33, 24, 9, 6, out);
    px(34, 25, 7, 4, '#1D1D2E');
    px(35, 25, 3, 2, cfg.accent);
    px(31, 26, 2, 2, out);
  } else if (cfg.glasses) {
    px(22, 24, 9, 6, out);
    px(23, 25, 7, 4, 'rgba(255, 248, 232, 0.28)');
    px(33, 24, 9, 6, out);
    px(34, 25, 7, 4, 'rgba(255, 248, 232, 0.28)');
    px(31, 26, 2, 1, out);
    // Re-draw pupils clearly inside glasses
    px(25, 27, 2, 2, out);
    px(36, 27, 2, 2, out);
  }

  // Mustache / Smile
  if (cfg.mustache) {
    px(27, 32, 10, 2, out);
    px(29, 36, 6, 2, out);
  }
  px(28, 34, 8, 2, '#8C4332');
  px(29, 34, 6, 1, '#FFF8E8');

  // Front hair bangs / Beanie / Cap
  px(18, 12, 28, 9, out);
  px(19, 13, 26, 7, cfg.hair);
  px(22, 19, 4, 3, cfg.hair);
  px(30, 19, 4, 3, cfg.hair);
  px(38, 19, 4, 3, cfg.hair);
  px(22, 15, 16, 2, 'rgba(255, 241, 201, 0.22)');

  if (cfg.beanie) {
    px(17, 7, 30, 11, out);
    px(18, 8, 28, 8, '#262432');
    px(17, 15, 30, 3, cfg.accent);
  } else if (cfg.cap) {
    px(18, 7, 28, 10, out);
    px(19, 8, 26, 8, '#262432');
    px(15, 15, 34, 3, '#C93B3B');
  }

  // Crisp pixel LIVE pill at top-left (no OS emoji)
  px(3, 3, 23, 9, out);
  px(4, 4, 21, 7, '#A82626');
  px(6, 6, 3, 3, '#FFF1C9');
  // Tiny pixel 'L' 'I' 'V' 'E' bars
  px(11, 5, 1, 5, '#FFF8E8'); px(12, 9, 2, 1, '#FFF8E8');
  px(15, 5, 1, 5, '#FFF8E8');
  px(17, 5, 1, 4, '#FFF8E8'); px(18, 9, 1, 1, '#FFF8E8'); px(19, 5, 1, 4, '#FFF8E8');
  px(21, 5, 3, 1, '#FFF8E8'); px(21, 7, 2, 1, '#FFF8E8'); px(21, 9, 3, 1, '#FFF8E8'); px(21, 5, 1, 5, '#FFF8E8');

  const { c, ctx } = createHiResCanvas(128, 128);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(pCanvas, 0, 0, 128, 128);
  VIP_PORTRAIT_CACHE[vipId] = c;
  return c;
}

export function getArtImage(key) {
  if (!key) return null;
  const img = LOADED_ART[key];
  if (img && img.complete && img.naturalWidth > 0) return img;
  if (key.startsWith('portrait_vip_')) {
    return bakeVipStreamerPortrait(key.replace('portrait_', ''));
  }
  if (key.startsWith('portrait_')) {
    const charId = key.slice('portrait_'.length);
    const fb = PORTRAIT_FALLBACK_MAP[charId];
    if (fb) {
      const fbImg = LOADED_ART[`portrait_${fb}`];
      if (fbImg && fbImg.complete && fbImg.naturalWidth > 0) return fbImg;
    }
  }
  return null;
}

export function getPortraitUrl(key) {
  if (key && IMAGE_MANIFEST[`portrait_${key}`]) {
    return IMAGE_MANIFEST[`portrait_${key}`];
  }
  const fb = key ? PORTRAIT_FALLBACK_MAP[key] : null;
  if (fb && IMAGE_MANIFEST[`portrait_${fb}`]) {
    return IMAGE_MANIFEST[`portrait_${fb}`];
  }
  return IMAGE_MANIFEST.portrait_awen;
}

export const CHARACTER_STYLES = {
  awen: { name: 'Awen', skin: '#efc198', hair: '#231e1b', shirt: '#2b8a6b', pants: '#2f3842', apron: '#6c4529', glasses: true, voicePitch: 430 },
  pakhok: { name: 'Pak Hok', skin: '#e5b389', hair: '#d8dee3', shirt: '#f4eee2', pants: '#4a3a2c', vest: '#8c5530', glasses: true, mustache: true, voicePitch: 290 },
  kaksiti: { name: 'Kak Siti', skin: '#dda67c', hair: '#2a1f1a', shirt: '#f5efe3', pants: '#2c3d35', apron: '#d99a32', hijab: '#297a5e', voicePitch: 540 },
  bryan: { name: 'Bryan (Rival)', skin: '#f0c59e', hair: '#5c3923', shirt: '#21242e', pants: '#171921', collar: '#ff499e', shades: true, voicePitch: 365 },
  jukir: { name: 'Oknum Jukir', skin: '#cf956a', hair: '#1f1a17', shirt: '#ff6b1a', pants: '#2d3748', cap: '#262d36', voicePitch: 310 },
  ormas: { name: 'Oknum Ormas', skin: '#c98e64', hair: '#191919', shirt: '#d95d1e', pants: '#1f1f1f', beret: '#961e1e', mustache: true, voicePitch: 250 },
  darto: { name: 'Bang Darto', skin: '#d1986e', hair: '#2e221b', shirt: '#7a5943', pants: '#2e2620', mustache: true, voicePitch: 300 },
  engkong: { name: 'Engkong Lim', skin: '#e3b48c', hair: '#e8edf0', shirt: '#f3ead8', pants: '#52493f', glasses: true, mustache: true, voicePitch: 270 },
  ojol: { name: 'Sopir Logistik', skin: '#d4a077', hair: '#1d1d1d', shirt: '#26a84c', pants: '#1f2429', helmet: '#26a84c', voicePitch: 410 },
  mafia: { name: 'Mafia Tanah', skin: '#e6b892', hair: '#1a1a1a', shirt: '#2c3240', pants: '#1a1e26', collar: '#c83e3e', shades: true, voicePitch: 320 },
  ratna: { name: 'Bu Ratna (Bank)', skin: '#e6ba95', hair: '#261b17', shirt: '#234573', pants: '#182b47', collar: '#f4e8d1', glasses: true, bun: true, voicePitch: 490 }
};

// Draw Studio-Grade Multi-State Portrait onto any Canvas
// Supports: 4x6 Expression Sheet (idle/blink/talk1/talk2), Per-Expression Images, OR Automatic Fallback
// to single portrait_<id>.webp with organic breathing bob, blink cue & vowel-synced lip-sync!
export function drawExpressivePortrait(canvas, key, emotion = 'neutral', talking = false, blinking = false, opts = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const t = Number(opts?.t) || 0;
  const mouthOpen = Number(opts?.mouthOpen) || (talking ? 1 : 0); // 0=closed, 1=half, 2=wide vowel
  const rawEmo = String(emotion || 'neutral').toLowerCase();
  const normEmo = normalizeEmotion(rawEmo);

  const sheet = getPortraitSheet(key);
  const stateImg = !sheet ? getPortraitStateImage(key, rawEmo) : null;
  const directImg = LOADED_ART[`portrait_${key}`];
  const fallbackImg = getArtImage(`portrait_${key}`) || getArtImage('portrait_awen');

  ctx.clearRect(0, 0, W, H);
  // Warm dark espresso backing (ART_STYLE.md — replaces cold flat green/black)
  ctx.fillStyle = normEmo === 'sad' ? '#1D2234' : normEmo === 'angry' || normEmo === 'shock' ? '#2A1816' : '#241712';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Organic breathing bob (integer-snapped to preserve pixel crispness!)
  const breathBob = Math.round(Math.sin(t * 2.4) * 1.4);
  const talkBob = talking && mouthOpen > 0 ? (mouthOpen >= 2 ? -2 : -1) : 0;
  const blinkDip = blinking && !sheet ? 1 : 0;

  if (sheet) {
    const emotions = sheet.emotions || EMOTION_LIST;
    let row = emotions.indexOf(rawEmo);
    if (row < 0) row = emotions.indexOf(normEmo);
    if (row < 0) row = 0;
    row = Math.min(Math.max(0, row), Math.max(0, sheet.rows - 1));

    let col = 0;
    if (blinking) {
      col = Math.min(1, sheet.cols - 1);
    } else if (talking && mouthOpen >= 2) {
      col = Math.min(3, sheet.cols - 1);
    } else if (talking && mouthOpen >= 1) {
      col = Math.min(2, sheet.cols - 1);
    }

    const cellW = Math.floor(sheet.img.naturalWidth / sheet.cols);
    const cellH = Math.floor(sheet.img.naturalHeight / sheet.rows);
    const dx = 0;
    const dy = Math.round(breathBob + talkBob);
    ctx.drawImage(sheet.img, col * cellW, row * cellH, cellW, cellH, dx, dy, W, H);
  } else if (stateImg || fallbackImg) {
    const img = stateImg || fallbackImg;
    const scaleX = talking && mouthOpen >= 2 ? 1.025 : talking && mouthOpen === 1 ? 1.012 : 1.0;
    const scaleY = blinking ? 0.988 : talking && mouthOpen >= 2 ? 1.03 : talking && mouthOpen === 1 ? 1.015 : 1.0;
    const dw = Math.round(W * scaleX);
    const dh = Math.round(H * scaleY);
    const dx = Math.round((W - dw) / 2);
    const dy = Math.round((H - dh) / 2 + breathBob + talkBob + blinkDip);
    ctx.drawImage(img, dx, dy, dw, dh);

    // Subtle atmospheric emotion rim vignette (restrained ASFTU mood lighting, no flat color smear)
    if (normEmo === 'angry' || normEmo === 'shock') {
      const rg = ctx.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.72);
      rg.addColorStop(0, 'rgba(201, 59, 59, 0)');
      rg.addColorStop(1, normEmo === 'shock' ? 'rgba(201, 59, 59, 0.32)' : 'rgba(201, 59, 59, 0.22)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    } else if (normEmo === 'sad') {
      const sg = ctx.createLinearGradient(0, 0, 0, H);
      sg.addColorStop(0, 'rgba(36, 52, 82, 0.24)');
      sg.addColorStop(1, 'rgba(24, 34, 56, 0.06)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, W, H);
    } else if (normEmo === 'happy') {
      const hg = ctx.createLinearGradient(0, 0, 0, H);
      hg.addColorStop(0, 'rgba(255, 216, 138, 0.14)');
      hg.addColorStop(1, 'rgba(255, 216, 138, 0)');
      ctx.fillStyle = hg;
      ctx.fillRect(0, 0, W, H);
    } else if (normEmo === 'smug') {
      const mg = ctx.createLinearGradient(0, 0, W, H);
      mg.addColorStop(0, 'rgba(74, 66, 110, 0.18)');
      mg.addColorStop(1, 'rgba(217, 78, 138, 0.12)');
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle eyelid blink veil on fallback single portrait so organic blinking is felt without altering art
    if (blinking) {
      ctx.fillStyle = 'rgba(42, 26, 20, 0.16)';
      ctx.fillRect(0, 0, W, Math.round(H * 0.44));
    }

    // If a custom portrait was registered via manifest and is still downloading, swap in once loaded
    if (directImg && directImg !== img && !directImg.complete) {
      directImg.addEventListener('load', () => drawExpressivePortrait(canvas, key, emotion, talking, blinking, opts), { once: true });
    }
  } else {
    const fbKey = PORTRAIT_FALLBACK_MAP[key];
    const loadImg =
      LOADED_ART[`portrait_${key}`] ||
      (fbKey ? LOADED_ART[`portrait_${fbKey}`] : null) ||
      LOADED_ART.portrait_awen;
    if (loadImg) {
      loadImg.addEventListener('load', () => drawExpressivePortrait(canvas, key, emotion, talking, blinking, opts), { once: true });
    }
  }

  // Subtle pixel-art inner parchment/espresso corner shadow for portrait depth
  ctx.strokeStyle = 'rgba(42, 26, 20, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);
  ctx.restore();
}

// ============================================================
// 2. 32-BIT PAINTERLY HI-BIT FURNITURE SPRITES (Matches bg_kopitiam_interior.webp Palette!)
// ============================================================

const FURNITURE_CACHE = {};

function createHiResCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

// ============================================================
// 1B. 16x16 PIXEL-ART UI ICON ATLAS (Replaces Raw OS Emojis in HUD, Canvas, City Map & Prep!)
// ============================================================
const PIXEL_UI_ICON_CACHE = {};
const PIXEL_UI_ICON_URL_CACHE = {};

export const PIXEL_UI_ICON_IDS = [
  'sun', 'rain', 'hot', 'cloud',
  'journal', 'chart', 'sound_on', 'sound_off', 'home', 'trophy',
  'fire', 'bolt', 'hourglass', 'pause', 'play', 'fast_forward',
  'box', 'scroll', 'coin', 'snowflake', 'megaphone', 'warning', 'camera', 'anger', 'star', 'heart',
  'coffee', 'toast', 'egg', 'noodle', 'iced_drink',
  'clipboard', 'supply', 'tag', 'strategy', 'chair', 'users', 'map',
  'lantern', 'campus', 'building', 'scooter', 'compass', 'bulb', 'ledger'
];

export function mapEmojiToPixelIcon(ch) {
  const s = String(ch || '').trim();
  if (!s) return 'coffee';
  if (s.includes('☕') || s.includes('🫖')) return 'coffee';
  if (s.includes('🍞') || s.includes('🥐') || s.includes('🥖') || s.includes('🍌')) return 'toast';
  if (s.includes('🥚') || s.includes('🍳')) return 'egg';
  if (s.includes('🍜') || s.includes('🍛') || s.includes('🍚')) return 'noodle';
  if (s.includes('🧋') || s.includes('🧊') || s.includes('🥤') || s.includes('🍵')) return 'iced_drink';
  if (s.includes('💢') || s.includes('😠')) return 'anger';
  if (s.includes('📸') || s.includes('🎥')) return 'camera';
  if (s.includes('🔥')) return 'fire';
  if (s.includes('⚡')) return 'bolt';
  if (s.includes('🌧')) return 'rain';
  if (s.includes('☀')) return 'sun';
  if (s.includes('❤') || s.includes('♥')) return 'heart';
  if (s.includes('⭐') || s.includes('🌟') || s.includes('✨')) return 'star';
  if (s.includes('😋')) return 'heart';
  return 'coffee';
}

function bakePixelUiIcon(id) {
  if (typeof document === 'undefined') return null;
  if (PIXEL_UI_ICON_CACHE[id]) return PIXEL_UI_ICON_CACHE[id];

  const { c, ctx } = createHiResCanvas(16, 16);
  const p = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };
  const O = '#2A1A14'; // Warm espresso master outline

  switch (id) {
    case 'sun':
      p(5, 5, 6, 6, O); p(6, 6, 4, 4, '#F5B841'); p(6, 6, 2, 2, '#FFF1C9');
      p(7, 1, 2, 3, '#F5B841'); p(7, 12, 2, 3, '#F5B841');
      p(1, 7, 3, 2, '#F5B841'); p(12, 7, 3, 2, '#F5B841');
      p(3, 3, 2, 2, '#FAD4A6'); p(11, 3, 2, 2, '#FAD4A6');
      p(3, 11, 2, 2, '#FAD4A6'); p(11, 11, 2, 2, '#FAD4A6');
      break;
    case 'hot':
      p(4, 4, 8, 8, O); p(5, 5, 6, 6, '#E87E38'); p(6, 6, 4, 4, '#F5B841'); p(7, 7, 2, 2, '#FFF1C9');
      p(7, 1, 2, 2, '#C93B3B'); p(7, 13, 2, 2, '#C93B3B');
      p(1, 7, 2, 2, '#C93B3B'); p(13, 7, 2, 2, '#C93B3B');
      p(2, 2, 2, 2, '#E87E38'); p(12, 2, 2, 2, '#E87E38');
      p(2, 12, 2, 2, '#E87E38'); p(12, 12, 2, 2, '#E87E38');
      break;
    case 'rain':
      p(3, 3, 10, 6, O); p(4, 4, 8, 4, '#6E7DA2'); p(5, 3, 6, 3, '#9DB4D4');
      p(4, 10, 2, 3, '#8CB8DE'); p(8, 11, 2, 3, '#8CB8DE'); p(11, 10, 2, 3, '#8CB8DE');
      break;
    case 'cloud':
      p(3, 5, 10, 6, O); p(5, 3, 6, 3, O);
      p(4, 6, 8, 4, '#E8D5AE'); p(6, 4, 4, 3, '#FFF8E8');
      break;
    case 'journal':
      p(3, 2, 10, 12, O); p(4, 3, 8, 10, '#A83232'); p(4, 3, 2, 10, '#6E1E1E');
      p(7, 5, 4, 2, '#F5B841'); p(7, 8, 4, 1, '#FAD4A6'); p(11, 12, 2, 3, '#F5B841');
      break;
    case 'chart':
      p(2, 2, 12, 12, O); p(3, 3, 10, 10, '#241712');
      p(4, 9, 2, 3, '#8CB8DE'); p(7, 6, 2, 6, '#F5B841'); p(10, 4, 2, 8, '#52B788');
      break;
    case 'sound_on':
      p(2, 5, 4, 6, O); p(5, 3, 4, 10, O);
      p(3, 6, 3, 4, '#F4E7CB'); p(6, 4, 2, 8, '#F5B841');
      p(10, 6, 1, 4, '#FAD4A6'); p(12, 4, 1, 8, '#F5B841');
      break;
    case 'sound_off':
      p(2, 5, 4, 6, O); p(5, 3, 4, 10, O);
      p(3, 6, 3, 4, '#9E8C7A'); p(6, 4, 2, 8, '#7A6A5A');
      p(10, 5, 2, 2, '#C93B3B'); p(12, 7, 2, 2, '#C93B3B');
      p(10, 9, 2, 2, '#C93B3B'); p(12, 5, 2, 2, '#C93B3B');
      break;
    case 'home':
      p(7, 2, 2, 2, O); p(5, 3, 6, 2, O); p(2, 5, 12, 3, O);
      p(3, 6, 10, 2, '#C93B3B'); p(6, 4, 4, 2, '#C93B3B');
      p(3, 8, 10, 6, O); p(4, 8, 8, 5, '#F4E7CB'); p(7, 10, 2, 3, '#7A4A28');
      break;
    case 'trophy':
      p(4, 2, 8, 7, O); p(2, 3, 2, 4, '#D9A441'); p(12, 3, 2, 4, '#D9A441');
      p(5, 3, 6, 5, '#F5B841'); p(6, 3, 2, 3, '#FFF1C9');
      p(7, 9, 2, 3, O); p(5, 12, 6, 2, O); p(6, 12, 4, 1, '#D9A441');
      break;
    case 'fire':
      p(6, 1, 4, 4, O); p(4, 4, 8, 9, O); p(5, 12, 6, 2, O);
      p(5, 5, 6, 7, '#E87E38'); p(6, 3, 4, 7, '#F5B841'); p(7, 8, 2, 4, '#FFF1C9');
      break;
    case 'bolt':
      p(7, 1, 5, 6, O); p(4, 6, 8, 4, O); p(4, 9, 5, 6, O);
      p(8, 2, 3, 5, '#F5B841'); p(5, 7, 6, 2, '#FFF1C9'); p(5, 9, 3, 5, '#F5B841');
      break;
    case 'hourglass':
      p(3, 2, 10, 2, O); p(3, 12, 10, 2, O); p(4, 4, 8, 8, O);
      p(5, 4, 6, 3, '#FAD4A6'); p(7, 7, 2, 2, '#F5B841'); p(5, 9, 6, 3, '#E8D5AE');
      break;
    case 'pause':
      p(3, 3, 4, 10, O); p(9, 3, 4, 10, O);
      p(4, 4, 2, 8, '#F4E7CB'); p(10, 4, 2, 8, '#F4E7CB');
      break;
    case 'play':
      p(4, 2, 3, 12, O); p(7, 4, 3, 8, O); p(10, 6, 3, 4, O);
      p(5, 3, 2, 10, '#52B788'); p(7, 5, 2, 6, '#52B788'); p(9, 7, 2, 2, '#FFF1C9');
      break;
    case 'fast_forward':
      p(2, 3, 5, 10, O); p(8, 3, 6, 10, O);
      p(3, 4, 2, 8, '#F5B841'); p(5, 6, 1, 4, '#F5B841');
      p(9, 4, 2, 8, '#F5B841'); p(11, 6, 2, 4, '#FFF1C9');
      break;
    case 'box':
      p(2, 4, 12, 10, O); p(3, 5, 10, 8, '#A86E3E'); p(3, 5, 10, 3, '#C88D54');
      p(7, 5, 2, 8, '#7A4A28'); p(3, 8, 10, 1, O);
      break;
    case 'scroll':
    case 'ledger':
      p(3, 2, 10, 12, O); p(4, 3, 8, 10, '#F4E7CB');
      p(5, 5, 6, 1, '#7A4A28'); p(5, 7, 6, 1, '#7A4A28'); p(5, 9, 4, 1, '#2E7D63');
      p(2, 3, 2, 2, '#D9A441'); p(12, 11, 2, 2, '#D9A441');
      break;
    case 'coin':
      p(4, 2, 8, 12, O); p(2, 4, 12, 8, O);
      p(4, 4, 8, 8, '#F5B841'); p(5, 3, 6, 10, '#F5B841');
      p(5, 4, 2, 4, '#FFF1C9'); p(7, 5, 2, 6, '#A86E3E');
      break;
    case 'snowflake':
      p(7, 2, 2, 12, '#8CB8DE'); p(2, 7, 12, 2, '#8CB8DE');
      p(4, 4, 2, 2, '#E6F4FF'); p(10, 4, 2, 2, '#E6F4FF');
      p(4, 10, 2, 2, '#E6F4FF'); p(10, 10, 2, 2, '#E6F4FF');
      break;
    case 'megaphone':
      p(2, 6, 5, 5, O); p(6, 4, 7, 9, O);
      p(3, 7, 3, 3, '#F5B841'); p(7, 5, 5, 7, '#F4E7CB'); p(11, 5, 1, 7, '#C93B3B');
      p(4, 11, 2, 3, O);
      break;
    case 'warning':
      p(7, 2, 2, 2, O); p(5, 4, 6, 3, O); p(3, 7, 10, 4, O); p(2, 11, 12, 3, O);
      p(6, 5, 4, 3, '#F5B841'); p(4, 8, 8, 5, '#F5B841');
      p(7, 6, 2, 4, O); p(7, 11, 2, 1, O);
      break;
    case 'camera':
      p(2, 5, 12, 8, O); p(5, 3, 5, 2, O);
      p(3, 6, 10, 6, '#3B4254'); p(6, 7, 4, 4, '#8CB8DE'); p(7, 8, 2, 2, '#FFF8E8');
      p(11, 6, 2, 2, '#C93B3B');
      break;
    case 'anger':
      p(2, 2, 5, 5, O); p(9, 2, 5, 5, O); p(2, 9, 5, 5, O); p(9, 9, 5, 5, O);
      p(3, 3, 3, 3, '#C93B3B'); p(10, 3, 3, 3, '#C93B3B');
      p(3, 10, 3, 3, '#C93B3B'); p(10, 10, 3, 3, '#C93B3B');
      p(6, 6, 4, 4, '#FAD4A6');
      break;
    case 'star':
      p(7, 1, 2, 14, O); p(1, 7, 14, 2, O); p(4, 4, 8, 8, O);
      p(7, 2, 2, 12, '#F5B841'); p(2, 7, 12, 2, '#F5B841'); p(5, 5, 6, 6, '#FFF1C9');
      break;
    case 'heart':
      p(2, 4, 5, 5, O); p(9, 4, 5, 5, O); p(3, 7, 10, 4, O); p(5, 10, 6, 3, O); p(7, 13, 2, 1, O);
      p(3, 5, 4, 3, '#E85D75'); p(9, 5, 4, 3, '#E85D75'); p(4, 7, 8, 3, '#E85D75'); p(6, 10, 4, 2, '#E85D75');
      p(4, 5, 2, 1, '#FFF1C9');
      break;
    case 'coffee':
      p(3, 6, 9, 8, O); p(11, 7, 3, 5, O); p(12, 8, 1, 3, '#F4E7CB');
      p(4, 7, 7, 6, '#F4E7CB'); p(4, 9, 7, 2, '#2E7D63'); p(4, 7, 7, 1, '#5C3A21');
      p(5, 3, 1, 2, '#FFF1C9'); p(8, 2, 1, 3, '#FFF1C9');
      break;
    case 'toast':
      p(2, 4, 12, 10, O); p(3, 5, 10, 8, '#C8803B'); p(4, 6, 8, 6, '#F4E7CB');
      p(5, 7, 6, 4, '#52B788'); p(6, 8, 4, 2, '#F5B841');
      break;
    case 'egg':
      p(2, 5, 12, 8, O); p(3, 6, 10, 6, '#FFF8E8');
      p(5, 7, 3, 3, '#F5B841'); p(9, 7, 3, 3, '#F5B841');
      p(6, 8, 1, 1, '#FFF1C9'); p(10, 8, 1, 1, '#FFF1C9');
      break;
    case 'noodle':
      p(2, 7, 12, 7, O); p(3, 8, 10, 5, '#2E7D63'); p(4, 6, 8, 3, '#E87E38');
      p(5, 5, 6, 2, '#F5B841'); p(10, 3, 3, 1, '#A86E3E'); p(9, 4, 3, 1, '#A86E3E');
      break;
    case 'iced_drink':
      p(4, 4, 8, 10, O); p(8, 1, 2, 4, '#E85D75');
      p(5, 5, 6, 8, '#A86E3E'); p(5, 9, 6, 4, '#F4E7CB'); p(6, 6, 2, 2, '#E6F4FF');
      break;
    case 'clipboard':
      p(3, 2, 10, 12, O); p(5, 1, 6, 3, '#D9A441');
      p(4, 4, 8, 9, '#F4E7CB'); p(5, 6, 6, 1, '#2E7D63'); p(5, 8, 6, 1, '#7A4A28'); p(5, 10, 4, 1, '#7A4A28');
      break;
    case 'supply':
      p(2, 3, 12, 10, O); p(3, 4, 10, 8, '#241712');
      p(4, 9, 2, 2, '#52B788'); p(6, 7, 2, 2, '#52B788'); p(8, 8, 2, 2, '#F5B841'); p(10, 5, 2, 3, '#52B788');
      break;
    case 'tag':
      p(2, 4, 10, 8, O); p(10, 6, 4, 4, O);
      p(3, 5, 8, 6, '#F5B841'); p(10, 7, 3, 2, '#F5B841'); p(11, 7, 1, 1, O);
      p(4, 7, 5, 2, '#7A4A28');
      break;
    case 'strategy':
      p(4, 2, 8, 8, O); p(5, 3, 6, 6, '#F5B841'); p(6, 4, 2, 2, '#FFF1C9');
      p(6, 10, 4, 4, O); p(7, 11, 2, 2, '#8CB8DE');
      break;
    case 'chair':
      p(4, 2, 8, 6, O); p(5, 3, 6, 4, '#A86E3E');
      p(3, 7, 10, 3, O); p(4, 8, 8, 1, '#C88D54');
      p(4, 10, 2, 4, O); p(10, 10, 2, 4, O);
      break;
    case 'users':
      p(3, 3, 4, 4, O); p(4, 4, 2, 2, '#EAB991'); p(2, 8, 6, 5, O); p(3, 9, 4, 3, '#2E7D63');
      p(9, 4, 4, 4, O); p(10, 5, 2, 2, '#EAB991'); p(8, 9, 6, 4, O); p(9, 10, 4, 2, '#F5B841');
      break;
    case 'map':
    case 'compass':
      p(2, 3, 12, 10, O); p(3, 4, 3, 8, '#F4E7CB'); p(6, 4, 4, 8, '#E8D5AE'); p(10, 4, 3, 8, '#F4E7CB');
      p(4, 6, 2, 2, '#C93B3B'); p(7, 8, 3, 1, '#2E7D63'); p(10, 6, 2, 2, '#4E7AA8');
      break;
    case 'lantern':
      p(7, 1, 2, 2, O); p(4, 3, 8, 9, O); p(5, 4, 6, 7, '#C93B3B');
      p(6, 5, 4, 5, '#F5B841'); p(7, 6, 2, 3, '#FFF1C9'); p(7, 12, 2, 3, '#D9A441');
      break;
    case 'campus':
      p(2, 5, 12, 4, O); p(3, 6, 10, 2, '#3B5998'); p(5, 9, 6, 4, O); p(6, 9, 4, 3, '#4E7AA8');
      p(12, 8, 2, 4, '#F5B841');
      break;
    case 'building':
      p(3, 2, 10, 12, O); p(4, 3, 8, 10, '#3B4D63');
      p(5, 4, 2, 2, '#FAD4A6'); p(9, 4, 2, 2, '#FAD4A6');
      p(5, 8, 2, 2, '#8CB8DE'); p(9, 8, 2, 2, '#FAD4A6');
      break;
    case 'scooter':
      p(3, 7, 10, 4, O); p(9, 4, 3, 4, O);
      p(4, 8, 8, 2, '#2E7D63'); p(3, 11, 3, 3, O); p(10, 11, 3, 3, O);
      p(4, 12, 1, 1, '#F4E7CB'); p(11, 12, 1, 1, '#F4E7CB');
      break;
    case 'bulb':
      p(5, 2, 6, 7, O); p(6, 3, 4, 5, '#F5B841'); p(7, 4, 2, 2, '#FFF1C9');
      p(6, 9, 4, 4, O); p(7, 10, 2, 2, '#E8D5AE');
      break;
    default:
      p(4, 4, 8, 8, O); p(5, 5, 6, 6, '#F5B841');
  }

  PIXEL_UI_ICON_CACHE[id] = c;
  return c;
}

export function getPixelUiIconCanvas(id) {
  return bakePixelUiIcon(id);
}

export function getPixelUiIconUrl(id) {
  if (typeof document === 'undefined') return '';
  if (!PIXEL_UI_ICON_URL_CACHE[id]) {
    const cv = bakePixelUiIcon(id);
    PIXEL_UI_ICON_URL_CACHE[id] = cv ? cv.toDataURL('image/png') : '';
  }
  return PIXEL_UI_ICON_URL_CACHE[id];
}

export function drawPixelUiIcon(ctx, id, x, y, size = 16) {
  const cv = bakePixelUiIcon(id);
  if (!cv) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cv, Math.round(x - size / 2), Math.round(y - size / 2), Math.round(size), Math.round(size));
  ctx.restore();
}

export function renderPixelIconHtml(id, alt = '', size = 16, extraClass = '') {
  const url = getPixelUiIconUrl(id);
  if (!url) return '';
  const cls = extraClass ? `pixel-icon ${extraClass}` : 'pixel-icon';
  return `<img src="${url}" alt="${alt}" class="${cls}" width="${size}" height="${size}" />`;
}

function roundBox(ctx, x, y, w, h, r, fill, stroke = '#3b2416', lw = 2) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke && lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function bake32BitMarbleTable() {
  const { c, ctx } = createHiResCanvas(96, 72);
  // Warm ambient occlusion shadow
  const sh = ctx.createRadialGradient(48, 56, 6, 48, 56, 38);
  sh.addColorStop(0, 'rgba(38, 22, 12, 0.42)');
  sh.addColorStop(1, 'rgba(38, 22, 12, 0)');
  ctx.fillStyle = sh;
  ctx.fillRect(6, 36, 84, 34);

  // Left & Right carved Peranakan bentwood stools
  for (const sx of [14, 82]) {
    ctx.fillStyle = '#472a18';
    ctx.fillRect(sx - 7, 42, 3.5, 16);
    ctx.fillRect(sx + 3.5, 42, 3.5, 16);
    ctx.fillRect(sx - 6, 51, 12, 2.5);
    const seatGrd = ctx.createLinearGradient(sx - 10, 31, sx + 10, 44);
    seatGrd.addColorStop(0, '#b87444');
    seatGrd.addColorStop(1, '#6b3d20');
    ctx.beginPath();
    ctx.ellipse(sx, 38, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = seatGrd;
    ctx.fill();
    ctx.strokeStyle = '#3b2314';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(sx - 2, 36.5, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 235, 200, 0.35)';
    ctx.fill();
  }

  // Carved dark teak pedestal
  roundBox(ctx, 43, 36, 10, 22, 3, '#54321d', '#331c0e', 2);
  ctx.fillStyle = '#7d4d2e';
  ctx.fillRect(45, 37, 3, 18);
  ctx.beginPath();
  ctx.ellipse(48, 57, 13, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#472916';
  ctx.fill();
  ctx.strokeStyle = '#2d180c';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Table wooden skirt/rim thickness
  ctx.beginPath();
  ctx.ellipse(48, 34, 28, 16.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#5c361e';
  ctx.fill();
  ctx.strokeStyle = '#361d0f';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Polished Cream Marble Tabletop with subtle veining & highlight
  const mGrd = ctx.createRadialGradient(40, 24, 3, 48, 30, 28);
  mGrd.addColorStop(0, '#ffffff');
  mGrd.addColorStop(0.55, '#f3ecde');
  mGrd.addColorStop(1, '#d6cbb6');
  ctx.beginPath();
  ctx.ellipse(48, 29, 26, 14.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = mGrd;
  ctx.fill();
  ctx.strokeStyle = '#7c4c2b';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Delicate marble veins
  ctx.strokeStyle = 'rgba(155, 142, 122, 0.38)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(30, 26);
  ctx.quadraticCurveTo(44, 33, 62, 23);
  ctx.moveTo(42, 20);
  ctx.quadraticCurveTo(50, 27, 65, 34);
  ctx.stroke();
  return c;
}

function bake32BitCommunalTable() {
  const { c, ctx } = createHiResCanvas(112, 74);
  const sh = ctx.createRadialGradient(56, 56, 10, 56, 56, 48);
  sh.addColorStop(0, 'rgba(38, 22, 12, 0.4)');
  sh.addColorStop(1, 'rgba(38, 22, 12, 0)');
  ctx.fillStyle = sh;
  ctx.fillRect(4, 38, 104, 32);

  // 4 Bentwood stools
  for (const [sx, sy] of [[18, 20], [94, 20], [18, 48], [94, 48]]) {
    ctx.beginPath();
    ctx.ellipse(sx, sy, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#8c5530';
    ctx.fill();
    ctx.strokeStyle = '#3b2314';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Table legs
  roundBox(ctx, 20, 44, 7, 16, 2, '#4a2b17', '#2b160a', 1.5);
  roundBox(ctx, 85, 44, 7, 16, 2, '#4a2b17', '#2b160a', 1.5);

  // Teak outer frame
  roundBox(ctx, 12, 18, 88, 32, 8, '#6b3e22', '#361d0f', 2.2);
  // Marble inner surface
  const mGrd = ctx.createLinearGradient(16, 19, 96, 46);
  mGrd.addColorStop(0, '#fcf8f0');
  mGrd.addColorStop(1, '#dcd1bc');
  roundBox(ctx, 16, 20, 80, 24, 5, mGrd, '#286e56', 2);
  // Peranakan jade runner inlay
  roundBox(ctx, 28, 28, 56, 8, 3, '#2d8265', '#1b5441', 1.2);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(53, 29.5, 6, 5);
  return c;
}

function bake32BitEquipment(type) {
  const { c, ctx } = createHiResCanvas(80, 74);
  const sh = ctx.createRadialGradient(40, 62, 6, 40, 62, 30);
  sh.addColorStop(0, 'rgba(30, 18, 10, 0.4)');
  sh.addColorStop(1, 'rgba(30, 18, 10, 0)');
  ctx.fillStyle = sh;
  ctx.fillRect(8, 46, 64, 26);

  if (type === 'ketel_pro') {
    roundBox(ctx, 14, 34, 52, 28, 5, '#6e4225', '#361d0f', 2);
    roundBox(ctx, 18, 39, 44, 18, 3, '#52301a', '#361d0f', 1.2);
    // Gleaming brass boiler
    const bGrd = ctx.createLinearGradient(18, 12, 42, 36);
    bGrd.addColorStop(0, '#ffe89c');
    bGrd.addColorStop(0.5, '#d49e35');
    bGrd.addColorStop(1, '#8c6115');
    roundBox(ctx, 19, 14, 22, 24, 6, bGrd, '#4a300a', 2);
    roundBox(ctx, 26, 8, 8, 7, 3, '#ffd166', '#4a300a', 1.8);
    // Chrome twin espresso head
    const sGrd = ctx.createLinearGradient(42, 16, 62, 36);
    sGrd.addColorStop(0, '#f8fafc');
    sGrd.addColorStop(1, '#94a3b8');
    roundBox(ctx, 43, 17, 19, 20, 4, sGrd, '#334155', 2);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(47, 25, 4, 6);
    ctx.fillRect(54, 25, 4, 6);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(52, 21, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'toaster_auto') {
    roundBox(ctx, 14, 36, 52, 26, 5, '#694024', '#361d0f', 2);
    const sGrd = ctx.createLinearGradient(18, 18, 62, 40);
    sGrd.addColorStop(0, '#ffffff');
    sGrd.addColorStop(0.5, '#cbd5e1');
    sGrd.addColorStop(1, '#7c8b9c');
    roundBox(ctx, 17, 20, 46, 22, 6, sGrd, '#334155', 2);
    // Golden kaya toast popping up!
    roundBox(ctx, 23, 11, 13, 12, 4, '#e5a352', '#704214', 1.8);
    roundBox(ctx, 44, 11, 13, 12, 4, '#e5a352', '#704214', 1.8);
    ctx.fillStyle = '#fff0b8';
    ctx.fillRect(26, 14, 7, 5);
    ctx.fillRect(47, 14, 7, 5);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(55, 31, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'kulkas_freezer') {
    const fGrd = ctx.createLinearGradient(16, 8, 64, 62);
    fGrd.addColorStop(0, '#f8fafc');
    fGrd.addColorStop(1, '#cbd5e1');
    roundBox(ctx, 16, 8, 48, 56, 6, fGrd, '#2c4257', 2.2);
    const glass = ctx.createLinearGradient(20, 12, 58, 48);
    glass.addColorStop(0, '#bae6fd');
    glass.addColorStop(1, '#38bdf8');
    roundBox(ctx, 21, 13, 38, 36, 4, glass, '#1d4e89', 1.8);
    // Milk cans & cold bottles inside
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(22, 24, 36, 2);
    ctx.fillRect(22, 36, 36, 2);
    for (let x = 25; x <= 48; x += 10) {
      roundBox(ctx, x, 16, 7, 8, 2, '#fef3c7', '#8c6239', 1);
      roundBox(ctx, x, 27, 7, 9, 2, '#dcfce7', '#1e6b52', 1);
      roundBox(ctx, x, 39, 7, 8, 2, '#ffffff', '#0284c7', 1);
    }
    roundBox(ctx, 22, 52, 36, 8, 2, '#334155', '#1e293b', 1);
  } else if (type === 'ac_split') {
    const aGrd = ctx.createLinearGradient(22, 8, 58, 62);
    aGrd.addColorStop(0, '#ffffff');
    aGrd.addColorStop(1, '#cbd5e1');
    roundBox(ctx, 22, 8, 36, 56, 7, aGrd, '#334155', 2);
    roundBox(ctx, 26, 13, 28, 16, 4, '#1e293b', '#475569', 1.5);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    for (let y = 17; y <= 25; y += 4) {
      ctx.beginPath();
      ctx.moveTo(29, y);
      ctx.lineTo(51, y);
      ctx.stroke();
    }
    roundBox(ctx, 30, 33, 20, 7, 3, '#0f172a', '#475569', 1);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('18°C', 40, 39);
  } else if (type === 'wifi_colokan') {
    roundBox(ctx, 12, 30, 56, 32, 6, '#754829', '#361d0f', 2);
    roundBox(ctx, 14, 28, 52, 8, 3, '#a86b3e', '#361d0f', 1.5);
    // Sleek laptop + coffee cup + router
    roundBox(ctx, 36, 14, 22, 14, 3, '#38bdf8', '#1e293b', 2);
    roundBox(ctx, 33, 27, 28, 4, 2, '#e2e8f0', '#334155', 1.2);
    roundBox(ctx, 18, 19, 12, 9, 2, '#1e293b', '#0f172a', 1.5);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(21, 23, 3, 2);
    ctx.fillRect(25, 23, 3, 2);
    // Socket strip
    roundBox(ctx, 22, 42, 36, 10, 3, '#f8fafc', '#334155', 1.5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(27, 45, 4, 4);
    ctx.fillRect(38, 45, 4, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(49, 45, 4, 4);
  } else if (type === 'lampion_peranakan') {
    // Carved teak floor lamp with glowing red silk lantern
    roundBox(ctx, 36, 32, 8, 30, 3, '#5c361e', '#2d180c', 1.8);
    ctx.beginPath();
    ctx.ellipse(40, 62, 14, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#472916';
    ctx.fill();
    ctx.strokeStyle = '#2d180c';
    ctx.lineWidth = 2;
    ctx.stroke();

    const lGrd = ctx.createRadialGradient(38, 20, 2, 40, 22, 17);
    lGrd.addColorStop(0, '#ffe082');
    lGrd.addColorStop(0.4, '#ef4444');
    lGrd.addColorStop(1, '#991b1b');
    ctx.beginPath();
    ctx.ellipse(40, 22, 15, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = lGrd;
    ctx.fill();
    ctx.strokeStyle = '#63171b';
    ctx.lineWidth = 2;
    ctx.stroke();
    roundBox(ctx, 32, 7, 16, 4, 2, '#ffd166', '#6b420c', 1.2);
    roundBox(ctx, 32, 33, 16, 4, 2, '#ffd166', '#6b420c', 1.2);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(38.5, 37, 3, 9);
  } else if (type === 'booth_ojol') {
    roundBox(ctx, 10, 28, 60, 34, 6, '#15803d', '#0b3d1e', 2.2);
    // Striped green & cream awning
    for (let i = 0; i < 6; i++) {
      roundBox(ctx, 10 + i * 10, 12, 10, 11, 2, i % 2 === 0 ? '#22c55e' : '#f8fafc', '#0b3d1e', 1.2);
    }
    // Kraft delivery bags & tablet
    roundBox(ctx, 16, 21, 13, 14, 2, '#d4a373', '#5c3a21', 1.5);
    roundBox(ctx, 32, 21, 13, 14, 2, '#d4a373', '#5c3a21', 1.5);
    roundBox(ctx, 50, 19, 13, 14, 3, '#38bdf8', '#0f172a', 1.5);
    roundBox(ctx, 18, 42, 44, 12, 4, '#0f2919', '#4ade80', 1.5);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('OJOL PICKUP', 40, 51);
  } else if (type === 'tanaman_monstera') {
    // Hand-painted blue & cream Peranakan porcelain pot + lush tropical Monstera leaves
    const potGrd = ctx.createLinearGradient(24, 38, 56, 62);
    potGrd.addColorStop(0, '#f8fafc');
    potGrd.addColorStop(1, '#cbd5e1');
    roundBox(ctx, 25, 39, 30, 23, 6, potGrd, '#1e3a5f', 2);
    roundBox(ctx, 22, 36, 36, 7, 3, '#e2e8f0', '#1e3a5f', 1.8);
    // Cobalt blue floral stripe on pot
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(28, 47, 24, 5);
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(32, 48.5, 4, 2);
    ctx.fillRect(44, 48.5, 4, 2);
    // Lush glossy green Monstera leaves
    const leaves = [
      { cx: 28, cy: 24, rx: 12, ry: 9, rot: -0.45, col: '#1f7a4c' },
      { cx: 52, cy: 25, rx: 12, ry: 9, rot: 0.45, col: '#228b57' },
      { cx: 40, cy: 17, rx: 13, ry: 10, rot: 0, col: '#2ea86a' }
    ];
    for (const lf of leaves) {
      ctx.save();
      ctx.translate(lf.cx, lf.cy);
      ctx.rotate(lf.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, lf.rx, lf.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = lf.col;
      ctx.fill();
      ctx.strokeStyle = '#124229';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Leaf central vein highlight
      ctx.strokeStyle = '#7be3b3';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, lf.ry - 3);
      ctx.lineTo(0, -lf.ry + 4);
      ctx.stroke();
      ctx.restore();
    }
  } else if (type === 'meja_bar_jendela') {
    // Sleek Teak High Bar Table & 2 Brass-Footed High Stools
    for (const sx of [16, 64]) {
      ctx.fillStyle = '#472a18';
      ctx.fillRect(sx - 4, 40, 3, 21);
      ctx.fillRect(sx + 1, 40, 3, 21);
      ctx.fillStyle = '#d49e35';
      ctx.fillRect(sx - 5, 52, 10, 2.5);
      ctx.beginPath();
      ctx.ellipse(sx, 38, 8.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#b87444';
      ctx.fill();
      ctx.strokeStyle = '#3b2314';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    roundBox(ctx, 24, 34, 6, 26, 2, '#4a2b17', '#2b160a', 1.6);
    roundBox(ctx, 50, 34, 6, 26, 2, '#4a2b17', '#2b160a', 1.6);
    const barGrd = ctx.createLinearGradient(18, 20, 62, 36);
    barGrd.addColorStop(0, '#c4834b');
    barGrd.addColorStop(1, '#7c451e');
    roundBox(ctx, 18, 22, 44, 15, 4, barGrd, '#361d0f', 2.2);
    ctx.fillStyle = 'rgba(255, 240, 200, 0.35)';
    ctx.fillRect(22, 24, 36, 3);
  } else if (type === 'rak_buku_kopi') {
    // Cozy Coffee Talk Vintage Teak Bookshelf packed with colorful books & vintage magazines
    roundBox(ctx, 14, 10, 52, 52, 5, '#6b3e22', '#2b160a', 2.2);
    roundBox(ctx, 18, 14, 44, 44, 3, '#3d2212', '#2b160a', 1.2);
    const bookCols = ['#e63946', '#457b9d', '#2a9d8f', '#e9c46a', '#f4a261', '#9b5de5', '#4ea8de'];
    for (let row = 0; row < 3; row++) {
      const sy = 16 + row * 14;
      ctx.fillStyle = '#7c4a27';
      ctx.fillRect(18, sy + 11, 44, 3);
      for (let b = 0; b < 6; b++) {
        const bx = 20 + b * 6.8;
        const bh = 8 + ((b + row) % 3);
        roundBox(ctx, bx, sy + 11 - bh, 5.5, bh, 1, bookCols[(b + row * 2) % bookCols.length], '#23140b', 0.9);
      }
    }
  } else if (type === 'jam_antik_bandul') {
    // Heritage 1998 Peranakan Grandfather Pendulum Clock
    roundBox(ctx, 25, 10, 30, 52, 5, '#5c3318', '#291408', 2.2);
    roundBox(ctx, 29, 34, 22, 24, 3, '#2b160a', '#c9932e', 1.4);
    // Brass pendulum
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(40, 36); ctx.lineTo(40, 51); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(40, 52, 4.5, 0, Math.PI * 2); ctx.fill();
    // Ivory clock dial
    ctx.beginPath(); ctx.arc(40, 22, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff9eb'; ctx.fill();
    ctx.strokeStyle = '#d49e35'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#24140a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(40, 22); ctx.lineTo(40, 15); ctx.moveTo(40, 22); ctx.lineTo(45, 22); ctx.stroke();
  } else if (type === 'panggung_akustik') {
    // Warm Live Acoustic Corner: Wooden Guitar on Stand + Vintage Vinyl Record Player!
    roundBox(ctx, 10, 44, 60, 18, 5, '#7a4927', '#331b0c', 2);
    // Vinyl Turntable on right
    roundBox(ctx, 42, 30, 24, 16, 3, '#472a18', '#231309', 1.6);
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.arc(52, 38, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(52, 38, 2.2, 0, Math.PI * 2); ctx.fill();
    // Acoustic Guitar on left
    ctx.fillStyle = '#d98a3c';
    ctx.strokeStyle = '#3b1e0a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(26, 40, 11, 13, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3b1e0a';
    ctx.beginPath(); ctx.arc(26, 39, 3.5, 0, Math.PI * 2); ctx.fill();
    roundBox(ctx, 22, 12, 5, 20, 2, '#5c3318', '#231309', 1.5);
    // Floating musical note
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('♪', 48, 24);
  } else if (type === 'mesin_roaster') {
    // Artisanal In-House Brass & Cast-Iron Coffee Bean Roaster Machine!
    roundBox(ctx, 14, 38, 52, 24, 5, '#334155', '#0f172a', 2);
    // Rotating copper roasting drum
    const rGrd = ctx.createLinearGradient(18, 16, 56, 38);
    rGrd.addColorStop(0, '#f59e0b');
    rGrd.addColorStop(0.5, '#b45309');
    rGrd.addColorStop(1, '#78350f');
    roundBox(ctx, 18, 20, 38, 22, 8, rGrd, '#3b1c08', 2.2);
    // Brass hopper funnel on top
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#4a2e08';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(27, 8); ctx.lineTo(47, 8); ctx.lineTo(41, 20); ctx.lineTo(33, 20); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Cooling tray on right
    ctx.fillStyle = '#4a2511';
    ctx.beginPath(); ctx.ellipse(54, 46, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d49e35'; ctx.lineWidth = 2; ctx.stroke();
  } else if (type === 'sistem_pos_qris') {
    // Sleek Modern Tablet POS Terminal + Glowing QRIS Acrylic Stand!
    roundBox(ctx, 12, 42, 56, 18, 5, '#6b4226', '#2b160a', 2);
    // Sleek tilted touchscreen POS
    roundBox(ctx, 16, 16, 32, 24, 4, '#0f172a', '#38bdf8', 2);
    ctx.fillStyle = '#45d19e';
    ctx.fillRect(20, 21, 14, 6);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(20, 30, 24, 5);
    // QRIS acrylic tabletop stand
    roundBox(ctx, 52, 20, 16, 22, 3, '#ffffff', '#1e293b', 1.8);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(54, 22, 12, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(55, 28, 10, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(58, 31, 4, 4);
  } else if (type === 'cctv_keamanan') {
    // Security Dome CCTV Camera + Official Free-Parking Shield Plaque!
    roundBox(ctx, 16, 12, 48, 22, 6, '#e2e8f0', '#334155', 2);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(40, 23, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(40, 23, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(54, 18, 2.5, 0, Math.PI * 2); ctx.fill();
    // Official shield badge underneath
    roundBox(ctx, 20, 39, 40, 19, 5, '#1e6b52', '#ffd166', 2);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CCTV 24J', 40, 51);
  }
  return c;
}

function bake32BitVintageSofa() {
  const { c, ctx } = createHiResCanvas(96, 72);
  // Warm ambient shadow
  const sh = ctx.createRadialGradient(48, 56, 8, 48, 56, 40);
  sh.addColorStop(0, 'rgba(38, 22, 12, 0.42)');
  sh.addColorStop(1, 'rgba(38, 22, 12, 0)');
  ctx.fillStyle = sh;
  ctx.fillRect(6, 36, 84, 32);

  // Carved dark teak sofa legs
  roundBox(ctx, 16, 48, 6, 12, 2, '#472916', '#2b160a', 1.6);
  roundBox(ctx, 74, 48, 6, 12, 2, '#472916', '#2b160a', 1.6);

  // Teak frame & rattan armrests
  roundBox(ctx, 12, 20, 72, 32, 8, '#7c4a27', '#361d0f', 2.2);
  // Plush Peranakan Jade Velvet Backrest & Seat Cushions
  const vGrd = ctx.createLinearGradient(18, 16, 78, 48);
  vGrd.addColorStop(0, '#36a37a');
  vGrd.addColorStop(1, '#185c44');
  roundBox(ctx, 18, 15, 60, 18, 6, vGrd, '#123d2d', 2);
  roundBox(ctx, 18, 31, 29, 17, 5, '#2b8a6b', '#123d2d', 1.8);
  roundBox(ctx, 49, 31, 29, 17, 5, '#2b8a6b', '#123d2d', 1.8);
  // Gold embroidered throw pillow
  roundBox(ctx, 22, 21, 14, 11, 4, '#ffd166', '#8c5a12', 1.5);
  // Compact round marble side table in front
  ctx.beginPath();
  ctx.ellipse(48, 53, 18, 8.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f5efe2';
  ctx.fill();
  ctx.strokeStyle = '#6b4226';
  ctx.lineWidth = 2;
  ctx.stroke();
  return c;
}

// ============================================================
// 2B. 32-BIT ILLUSTRATED INGREDIENT ITEM ARTWORK (Stardew / Dave the Diver Style!)
// ============================================================

const INGREDIENT_ICON_CACHE = {};
const MENU_ICON_CACHE = {};
const FURNITURE_PREVIEW_URL_CACHE = {};

function bake32BitIngredientIcon(ingId) {
  const { c, ctx } = createHiResCanvas(76, 76);

  // Soft warm spotlight backdrop behind every item icon
  const bg = ctx.createRadialGradient(38, 38, 4, 38, 38, 36);
  bg.addColorStop(0, 'rgba(255, 224, 150, 0.22)');
  bg.addColorStop(1, 'rgba(20, 30, 25, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 76, 76);

  // Contact shadow
  ctx.fillStyle = 'rgba(12, 8, 5, 0.36)';
  ctx.beginPath();
  ctx.ellipse(38, 64, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#331e12';

  if (ingId === 'kopi') {
    // Burlap Robusta coffee sack + crimson twine + glossy roasted beans!
    const sGrd = ctx.createLinearGradient(16, 16, 58, 62);
    sGrd.addColorStop(0, '#e3be8d');
    sGrd.addColorStop(0.6, '#b88b58');
    sGrd.addColorStop(1, '#7d5630');
    // Sack top ruffle
    roundBox(ctx, 25, 11, 26, 12, 5, '#d4a974', outline, 2);
    // Sack body
    ctx.beginPath();
    ctx.moveTo(24, 22);
    ctx.quadraticCurveTo(13, 38, 17, 58);
    ctx.quadraticCurveTo(38, 65, 59, 58);
    ctx.quadraticCurveTo(63, 38, 52, 22);
    ctx.closePath();
    ctx.fillStyle = sGrd;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Red ribbon tie
    roundBox(ctx, 23, 20, 30, 5, 2, '#d63e3e', outline, 1.5);
    // Heritage green badge on sack
    roundBox(ctx, 26, 32, 24, 17, 4, '#246b51', '#ffd166', 1.5);
    // Coffee bean emblem inside badge
    ctx.fillStyle = '#4a2815';
    ctx.beginPath();
    ctx.ellipse(38, 40.5, 6, 4.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Spilled glossy roasted coffee beans in foreground
    for (const [bx, by, rot] of [[22, 60, 0.3], [32, 62, -0.4], [48, 61, 0.5], [56, 58, -0.2]]) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      ctx.fillStyle = '#4a2511';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#241107';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = '#9c6644';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.quadraticCurveTo(0, 1.5, 4, 0);
      ctx.stroke();
      ctx.restore();
    }
  } else if (ingId === 'susu') {
    // Vintage Condensed Milk Tin Can + Golden Label + Creamy Splash!
    const tinGrd = ctx.createLinearGradient(18, 16, 58, 60);
    tinGrd.addColorStop(0, '#ffffff');
    tinGrd.addColorStop(0.5, '#e2e8f0');
    tinGrd.addColorStop(1, '#94a3b8');
    roundBox(ctx, 20, 18, 36, 44, 6, tinGrd, outline, 2.2);
    // Top metal rim
    ctx.beginPath();
    ctx.ellipse(38, 19, 18, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Cream-gold vintage wrap label
    roundBox(ctx, 21, 28, 34, 24, 2, '#f5d278', '#8c5a12', 1.4);
    roundBox(ctx, 21, 33, 34, 14, 1, '#1e6b52', '#ffd166', 1);
    // Creamy milk drop emblem
    ctx.fillStyle = '#fffdf7';
    ctx.beginPath();
    ctx.arc(38, 41, 4.5, 0, Math.PI * 2);
    ctx.moveTo(33.5, 40);
    ctx.lineTo(38, 33.5);
    ctx.lineTo(42.5, 40);
    ctx.fill();
    // Pouring milk swirl highlight
    ctx.fillStyle = '#fff9eb';
    ctx.beginPath();
    ctx.ellipse(54, 58, 9, 4.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4c3a3';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (ingId === 'roti') {
    // Thick Golden Pullman Toast Slices + Emerald Pandan Kaya Jar!
    // Back toast slice
    roundBox(ctx, 11, 20, 32, 38, 7, '#a86428', outline, 2.2);
    roundBox(ctx, 14, 23, 26, 32, 5, '#fce9c2', '#d99a4e', 1.5);
    // Front toast slice with kaya spread
    roundBox(ctx, 18, 26, 32, 36, 7, '#b56c2a', outline, 2.2);
    roundBox(ctx, 21, 29, 26, 30, 5, '#fff2d4', '#e0a55a', 1.4);
    // Butter pat + pandan kaya smear
    roundBox(ctx, 25, 34, 18, 16, 5, '#65b863', '#2d6e35', 1.2);
    roundBox(ctx, 30, 38, 9, 8, 2, '#ffe878', '#b8861d', 1.2);
    // Glass Kaya Jam Jar on right
    roundBox(ctx, 44, 30, 22, 31, 6, '#3da86d', outline, 2);
    roundBox(ctx, 46, 23, 18, 8, 3, '#e6a938', outline, 1.8);
    roundBox(ctx, 47, 40, 16, 11, 2, '#fff5dc', '#6b4226', 1.2);
    // Glass glint
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(48, 33, 3, 18);
  } else if (ingId === 'telur') {
    // Woven Rattan Basket cradling 4 Speckled Kampung Eggs!
    // Back eggs
    for (const [ex, ey, col] of [[28, 34, '#f5d7b5'], [48, 34, '#e6be95'], [38, 28, '#fae3c8'], [38, 39, '#dfb184']]) {
      ctx.beginPath();
      ctx.ellipse(ex, ey, 9.5, 12, 0, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Gloss highlight
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.ellipse(ex - 3, ey - 4, 2.2, 3.8, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Woven basket bowl
    const bGrd = ctx.createLinearGradient(14, 38, 62, 62);
    bGrd.addColorStop(0, '#d99e5b');
    bGrd.addColorStop(1, '#8c5525');
    ctx.beginPath();
    ctx.moveTo(14, 41);
    ctx.quadraticCurveTo(18, 63, 38, 63);
    ctx.quadraticCurveTo(58, 63, 62, 41);
    ctx.closePath();
    ctx.fillStyle = bGrd;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Woven rim + crosshatch lines
    roundBox(ctx, 12, 37, 52, 7, 4, '#e8b36d', outline, 2);
    ctx.strokeStyle = 'rgba(72, 38, 14, 0.45)';
    ctx.lineWidth = 1.5;
    for (let x = 22; x <= 54; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, 44);
      ctx.lineTo(x - 3, 60);
      ctx.stroke();
    }
  } else if (ingId === 'esgula') {
    // Shimmering Crystal Ice Cubes + Caramel Palm Sugar Batok!
    // Crystal ice cubes (left & back)
    const iceGrd = ctx.createLinearGradient(12, 16, 44, 52);
    iceGrd.addColorStop(0, '#e0f7ff');
    iceGrd.addColorStop(0.55, '#7dd3fc');
    iceGrd.addColorStop(1, '#0284c7');
    roundBox(ctx, 14, 22, 24, 24, 5, iceGrd, '#1e4e73', 2);
    roundBox(ctx, 28, 12, 22, 22, 5, iceGrd, '#1e4e73', 2);
    // Ice sparkle facets
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(18, 26, 7, 4);
    ctx.fillRect(32, 16, 6, 4);
    // Caramel Gula Aren Batok (domed brown palm sugar rounds)
    const gGrd = ctx.createRadialGradient(44, 44, 3, 48, 52, 20);
    gGrd.addColorStop(0, '#d98236');
    gGrd.addColorStop(0.65, '#8c4414');
    gGrd.addColorStop(1, '#4f2208');
    ctx.beginPath();
    ctx.arc(48, 52, 16, Math.PI, Math.PI * 2);
    ctx.lineTo(64, 57);
    ctx.quadraticCurveTo(48, 63, 32, 57);
    ctx.closePath();
    ctx.fillStyle = gGrd;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 220, 160, 0.35)';
    ctx.beginPath();
    ctx.ellipse(43, 45, 5, 2.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (ingId === 'cup') {
    // Iconic Iced Kopitiam Take-Away Cup with Dome Lid & Bamboo Straw!
    // Green straw
    ctx.save();
    ctx.translate(42, 18);
    ctx.rotate(0.18);
    roundBox(ctx, -3, -10, 6, 28, 2, '#4ade80', '#14532d', 1.8);
    ctx.restore();
    // Clear dome lid
    ctx.beginPath();
    ctx.arc(38, 27, 17, Math.PI, Math.PI * 2);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Cup tapered body filled with iced kopi susu swirl!
    const cGrd = ctx.createLinearGradient(22, 28, 54, 63);
    cGrd.addColorStop(0, '#6e3d1d');
    cGrd.addColorStop(0.55, '#c48b52');
    cGrd.addColorStop(1, '#f7e6c8');
    ctx.beginPath();
    ctx.moveTo(21, 28);
    ctx.lineTo(55, 28);
    ctx.lineTo(49, 63);
    ctx.lineTo(27, 63);
    ctx.closePath();
    ctx.fillStyle = cGrd;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Lid rim
    roundBox(ctx, 18, 25, 40, 6, 3, '#f8fafc', '#334155', 1.8);
    // Jade Kopitiam Cup Sleeve
    roundBox(ctx, 23, 39, 30, 14, 3, '#1e6b52', '#ffd166', 1.6);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(38, 46, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

export function getIngredientIconUrl(ingId) {
  if (typeof document === 'undefined') return '';
  if (!INGREDIENT_ICON_CACHE[ingId]) {
    INGREDIENT_ICON_CACHE[ingId] = bake32BitIngredientIcon(ingId).toDataURL('image/png');
  }
  return INGREDIENT_ICON_CACHE[ingId];
}

function bake32BitMenuIcon(menuId) {
  const { c, ctx } = createHiResCanvas(80, 80);
  const outline = '#331e12';

  // Warm cozy plate spotlight
  const bg = ctx.createRadialGradient(40, 42, 4, 40, 42, 38);
  bg.addColorStop(0, 'rgba(255, 224, 152, 0.24)');
  bg.addColorStop(1, 'rgba(18, 28, 23, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 80, 80);

  // Soft shadow
  ctx.fillStyle = 'rgba(12, 8, 5, 0.36)';
  ctx.beginPath();
  ctx.ellipse(40, 66, 26, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawSteam = (sx, sy) => {
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.72)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(sx + dx, sy);
      ctx.quadraticCurveTo(sx + dx - 3, sy - 6, sx + dx + 2, sy - 12);
      ctx.stroke();
    }
  };

  if (menuId === 'kopi_susu' || menuId === 'kopi_susu_panas' || menuId === 'kopi_o' || menuId === 'kopi_butter_spesial' || menuId === 'kopi_butter_rd') {
    // Classic Vintage Peranakan Floral Porcelain Cup & Saucer!
    // Saucer
    ctx.beginPath();
    ctx.ellipse(40, 60, 26, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f8f5ec';
    ctx.fill();
    ctx.strokeStyle = '#1e6b52';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Cup handle
    ctx.beginPath();
    ctx.arc(57, 44, 7.5, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#f8f5ec';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // Cup body
    const cupGrd = ctx.createLinearGradient(20, 30, 60, 58);
    cupGrd.addColorStop(0, '#ffffff');
    cupGrd.addColorStop(1, '#e2dac8');
    ctx.beginPath();
    ctx.moveTo(20, 32);
    ctx.lineTo(60, 32);
    ctx.quadraticCurveTo(58, 58, 40, 58);
    ctx.quadraticCurveTo(22, 58, 20, 32);
    ctx.closePath();
    ctx.fillStyle = cupGrd;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Vintage Peranakan jade band + floral dot
    ctx.fillStyle = '#247558';
    ctx.fillRect(23, 41, 34, 6);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(40, 44, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Liquid coffee top
    const liqCol = menuId === 'kopi_o' ? '#2c150a' : '#8c5228';
    ctx.beginPath();
    ctx.ellipse(40, 32, 19.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = liqCol;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (menuId === 'kopi_susu' || menuId === 'kopi_susu_panas') {
      // Creamy milk swirl
      ctx.strokeStyle = '#f7e4c2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(40, 32, 9, 0.2, Math.PI * 1.4);
      ctx.stroke();
    } else if (menuId === 'kopi_butter_spesial' || menuId === 'kopi_butter_rd') {
      // Melting golden salted butter slab on top!
      roundBox(ctx, 32, 26, 16, 9, 2.5, '#ffe566', '#9c6c10', 1.6);
      ctx.fillStyle = 'rgba(255, 240, 140, 0.65)';
      ctx.beginPath();
      ctx.ellipse(40, 35, 11, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawSteam(40, 22);
  } else if (menuId === 'es_kopi_susu' || menuId === 'es_kopi_pandan') {
    // Tall Layered Iced Kopi Glass with Ice Cubes & Bamboo Straw!
    ctx.save();
    ctx.translate(45, 18);
    ctx.rotate(0.16);
    roundBox(ctx, -3, -10, 6, 30, 2, '#4ade80', '#14532d', 1.8);
    ctx.restore();
    // Dome lid
    ctx.beginPath();
    ctx.arc(40, 28, 18, Math.PI, Math.PI * 2);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Layered iced coffee body
    const lg = ctx.createLinearGradient(0, 28, 0, 65);
    if (menuId === 'es_kopi_pandan') {
      lg.addColorStop(0, '#5c3114');
      lg.addColorStop(0.35, '#f5ebd8');
      lg.addColorStop(0.68, '#5bd188');
      lg.addColorStop(1, '#1e8a52');
    } else {
      lg.addColorStop(0, '#4f280e');
      lg.addColorStop(0.42, '#c88d54');
      lg.addColorStop(0.75, '#f7e7cc');
      lg.addColorStop(1, '#9c4e15');
    }
    ctx.beginPath();
    ctx.moveTo(22, 28);
    ctx.lineTo(58, 28);
    ctx.lineTo(52, 65);
    ctx.lineTo(28, 65);
    ctx.closePath();
    ctx.fillStyle = lg;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Floating translucent ice cubes
    roundBox(ctx, 29, 32, 9, 9, 2, 'rgba(224,247,255,0.75)', '#64748b', 1);
    roundBox(ctx, 41, 34, 9, 9, 2, 'rgba(224,247,255,0.75)', '#64748b', 1);
    roundBox(ctx, 19, 25, 42, 6, 3, '#f8fafc', '#334155', 1.8);
  } else if (menuId === 'teh_tarik') {
    // Tall Kopitiam Glass Mug of Frothy Golden Teh Tarik!
    ctx.beginPath();
    ctx.arc(58, 43, 8, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const tGrd = ctx.createLinearGradient(22, 26, 56, 64);
    tGrd.addColorStop(0, '#f4a243');
    tGrd.addColorStop(1, '#b85d19');
    roundBox(ctx, 22, 26, 36, 38, 6, tGrd, outline, 2.2);
    // Thick bubbly cream foam crown!
    ctx.fillStyle = '#fff6e3';
    for (const [fx, fy, fr] of [[28, 26, 7], [36, 23, 8.5], [45, 24, 8], [52, 26, 6.5]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c49a6c';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    drawSteam(40, 14);
  } else if (menuId === 'roti_srikaya' || menuId === 'toast_coklat_keju' || menuId === 'matcha_kaya_rd') {
    // Charcoal-Grilled Thick Toast Stack Cut Diagonally with Melting Filling!
    // Ceramic plate
    ctx.beginPath();
    ctx.ellipse(40, 58, 30, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f4efe6';
    ctx.fill();
    ctx.strokeStyle = '#1e6b52';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Back toast triangle
    roundBox(ctx, 16, 22, 34, 34, 7, '#a86024', outline, 2.2);
    roundBox(ctx, 20, 26, 26, 26, 4, '#fae3b4', '#d48d44', 1.4);
    // Front toast slice
    roundBox(ctx, 28, 28, 36, 32, 7, '#b86826', outline, 2.2);
    roundBox(ctx, 32, 32, 28, 24, 4, '#fff1cf', '#d9944a', 1.4);
    if (menuId === 'toast_coklat_keju') {
      // Glossy chocolate drizzle + grated golden cheddar pile!
      roundBox(ctx, 34, 34, 24, 18, 4, '#4a2312', '#2b1208', 1.2);
      ctx.fillStyle = '#ffd166';
      for (const [cx, cy] of [[38, 38], [44, 41], [50, 38], [41, 46], [49, 46]]) {
        ctx.fillRect(cx, cy, 5, 2.5);
      }
    } else {
      // Vibrant pandan kaya jam + melting butter slab!
      roundBox(ctx, 35, 35, 22, 16, 4, '#5ec26e', '#266e35', 1.2);
      roundBox(ctx, 40, 38, 12, 9, 2.5, '#ffe875', '#a87c16', 1.2);
    }
  } else if (menuId === 'telur_kampung') {
    // Traditional Kopitiam Bowl with Two Glistening Soft-Boiled Eggs & Soy Sauce!
    ctx.beginPath();
    ctx.ellipse(40, 52, 28, 16, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f8f5ec';
    ctx.fill();
    ctx.strokeStyle = '#1e6b52';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Soft translucent egg whites
    ctx.beginPath();
    ctx.ellipse(40, 48, 22, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf8';
    ctx.fill();
    // Soy sauce swirl pool
    ctx.beginPath();
    ctx.ellipse(40, 52, 14, 5, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(78, 38, 16, 0.72)';
    ctx.fill();
    // Two glossy golden runny yolks!
    for (const [yx, yy] of [[32, 46], [48, 47]]) {
      const yGrd = ctx.createRadialGradient(yx - 2, yy - 2, 1, yx, yy, 8);
      yGrd.addColorStop(0, '#fff07c');
      yGrd.addColorStop(0.6, '#f59e0b');
      yGrd.addColorStop(1, '#c25e00');
      ctx.beginPath();
      ctx.arc(yx, yy, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = yGrd;
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(yx - 2.5, yy - 2.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // White pepper specks
    ctx.fillStyle = '#5c4033';
    for (const [px, py] of [[36, 44], [43, 49], [40, 43], [51, 45]]) {
      ctx.fillRect(px, py, 1.8, 1.8);
    }
    drawSteam(40, 28);
  } else if (menuId === 'kaya_bun_warisan') {
    // Warm Glossy Golden Brioche Kaya Bun with Cold Butter Pat!
    ctx.beginPath();
    ctx.ellipse(40, 58, 28, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f4efe6';
    ctx.fill();
    ctx.strokeStyle = '#8c5530';
    ctx.lineWidth = 2;
    ctx.stroke();
    const bGrd = ctx.createRadialGradient(34, 34, 4, 40, 44, 24);
    bGrd.addColorStop(0, '#f5be6b');
    bGrd.addColorStop(0.7, '#c47427');
    bGrd.addColorStop(1, '#7c3f12');
    ctx.beginPath();
    ctx.ellipse(40, 44, 23, 16, 0, 0, Math.PI * 2);
    ctx.fillStyle = bGrd;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Split bun center showing kaya & butter!
    roundBox(ctx, 20, 45, 40, 5.5, 2, '#5ec26e', '#266e35', 1.2);
    roundBox(ctx, 32, 42, 16, 6, 2, '#ffe875', '#a87c16', 1.2);
    drawSteam(40, 22);
  } else if (menuId === 'mie_kari_kopitiam') {
    // Steaming Peranakan Laksa Curry Noodle Bowl with Shrimp, Egg & Green Onion!
    ctx.beginPath();
    ctx.ellipse(40, 52, 28, 15, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1e6b52'; ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.2; ctx.stroke();
    // Rich golden-orange laksa broth
    ctx.beginPath();
    ctx.ellipse(40, 46, 23, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ea580c'; ctx.fill();
    // Yellow noodle swirls
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(36, 46, 9, 0.3, Math.PI * 1.4); ctx.stroke();
    // Half boiled egg & prawn garnish
    ctx.fillStyle = '#fffbeb'; ctx.beginPath(); ctx.ellipse(50, 45, 7, 5, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(50, 45, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4ade80'; ctx.fillRect(30, 42, 4, 3); ctx.fillRect(40, 49, 4, 3);
    drawSteam(40, 24);
  } else if (menuId === 'pisang_goreng_kaya') {
    // Crispy Golden Fried Banana Fan drizzled with Kaya & Honey!
    ctx.beginPath(); ctx.ellipse(40, 58, 29, 9.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f4efe6'; ctx.fill(); ctx.strokeStyle = '#8c5530'; ctx.lineWidth = 2; ctx.stroke();
    for (const [bx, by, rot] of [[28, 44, -0.35], [40, 40, 0], [52, 44, 0.35]]) {
      ctx.save(); ctx.translate(bx, by); ctx.rotate(rot);
      roundBox(ctx, -9, -15, 18, 28, 7, '#e59a38', outline, 2);
      ctx.fillStyle = '#fde08d'; ctx.fillRect(-4, -10, 5, 16);
      ctx.restore();
    }
    // Kaya dipping cup on corner
    roundBox(ctx, 48, 44, 15, 13, 4, '#5ec26e', '#1e5631', 1.6);
  } else if (menuId === 'es_teh_leci') {
    // Sparkling Iced Lychee Tea with Translucent Lychee Fruit & Mint Leaf!
    ctx.save(); ctx.translate(46, 17); ctx.rotate(0.16);
    roundBox(ctx, -2.5, -9, 5, 28, 2, '#fb7185', '#881337', 1.6); ctx.restore();
    const lg = ctx.createLinearGradient(24, 24, 56, 64);
    lg.addColorStop(0, '#f97316'); lg.addColorStop(0.55, '#fbbf24'); lg.addColorStop(1, '#fef08a');
    roundBox(ctx, 23, 25, 34, 39, 7, lg, outline, 2.2);
    // Two translucent white lychee spheres + ice
    ctx.fillStyle = '#fff5f7'; ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(34, 48, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(46, 52, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Fresh green mint leaf on rim
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.ellipse(27, 25, 7, 4, -0.4, 0, Math.PI * 2); ctx.fill();
  } else if (menuId === 'kopi_gula_aren_botol' || menuId === 'cold_brew_rd') {
    // Iconic 1-Liter Artisanal Kopi Susu Gula Aren Bottle!
    roundBox(ctx, 32, 12, 16, 10, 3, '#1e6b52', outline, 2);
    const btGrd = ctx.createLinearGradient(24, 22, 56, 64);
    btGrd.addColorStop(0, '#6b3a1b'); btGrd.addColorStop(0.55, '#c88d54'); btGrd.addColorStop(1, '#f7e6c8');
    roundBox(ctx, 24, 22, 32, 42, 8, btGrd, outline, 2.2);
    roundBox(ctx, 26, 34, 28, 17, 3, '#fff9eb', '#1e6b52', 1.6);
    ctx.fillStyle = '#1e6b52'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
    ctx.fillText('1 LITER', 40, 46);
  } else if (menuId === 'nasi_lemak_komplit') {
    // Traditional Banana-Leaf Nasi Lemak with Egg, Crispy Anchovies, Cucumber & Red Sambal!
    ctx.beginPath(); ctx.ellipse(40, 52, 30, 14, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#2d8250'; ctx.fill(); ctx.strokeStyle = '#144528'; ctx.lineWidth = 2.2; ctx.stroke();
    // Fragrant coconut rice dome
    ctx.fillStyle = '#fffdf7'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(36, 46, 14, Math.PI, Math.PI * 2); ctx.lineTo(50, 51); ctx.lineTo(22, 51); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Rich red sambal spoonful
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.ellipse(52, 48, 10, 6, 0.2, 0, Math.PI * 2); ctx.fill();
    // Boiled egg & cucumber slices
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(24, 52, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffbeb'; ctx.beginPath(); ctx.ellipse(40, 55, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(40, 55, 2.8, 0, Math.PI * 2); ctx.fill();
    drawSteam(38, 24);
  } else {
    // Paket Pagi Hemat — Wooden Breakfast Tray with Kopi + Kaya Toast Combo!
    roundBox(ctx, 10, 42, 60, 22, 6, '#7c4a27', outline, 2.2);
    roundBox(ctx, 14, 45, 52, 15, 4, '#a86b3e', '#52301a', 1.2);
    // Mini toast on left
    roundBox(ctx, 18, 28, 22, 22, 4, '#b86826', outline, 1.8);
    roundBox(ctx, 21, 31, 16, 16, 3, '#fff0c8', '#5ec26e', 2);
    // Mini kopi cup on right
    roundBox(ctx, 44, 30, 19, 20, 4, '#ffffff', outline, 1.8);
    ctx.fillStyle = '#247558';
    ctx.fillRect(45.5, 37, 16, 4.5);
    ctx.beginPath();
    ctx.ellipse(53.5, 31, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#7c451e';
    ctx.fill();
    drawSteam(53, 22);
  }

  return c;
}

export function getMenuIconUrl(menuId) {
  if (typeof document === 'undefined') return '';
  if (!MENU_ICON_CACHE[menuId]) {
    MENU_ICON_CACHE[menuId] = bake32BitMenuIcon(menuId).toDataURL('image/png');
  }
  return MENU_ICON_CACHE[menuId];
}

export function getFurniturePreviewUrl(itemId) {
  if (typeof document === 'undefined') return '';
  if (!FURNITURE_PREVIEW_URL_CACHE[itemId]) {
    const atlas = getAtlas();
    const cv = atlas[itemId];
    FURNITURE_PREVIEW_URL_CACHE[itemId] = cv ? cv.toDataURL('image/png') : '';
  }
  return FURNITURE_PREVIEW_URL_CACHE[itemId];
}

export function getAtlas() {
  if (!FURNITURE_CACHE.meja_marmer) {
    FURNITURE_CACHE.meja_marmer = bake32BitMarbleTable();
    FURNITURE_CACHE.meja_komunal = bake32BitCommunalTable();
    FURNITURE_CACHE.sofa_vintage = bake32BitVintageSofa();
    FURNITURE_CACHE.meja_bar_jendela = bake32BitEquipment('meja_bar_jendela');
    FURNITURE_CACHE.rak_buku_kopi = bake32BitEquipment('rak_buku_kopi');
    FURNITURE_CACHE.jam_antik_bandul = bake32BitEquipment('jam_antik_bandul');
    FURNITURE_CACHE.panggung_akustik = bake32BitEquipment('panggung_akustik');
    FURNITURE_CACHE.ketel_pro = bake32BitEquipment('ketel_pro');
    FURNITURE_CACHE.toaster_auto = bake32BitEquipment('toaster_auto');
    FURNITURE_CACHE.kulkas_freezer = bake32BitEquipment('kulkas_freezer');
    FURNITURE_CACHE.ac_split = bake32BitEquipment('ac_split');
    FURNITURE_CACHE.wifi_colokan = bake32BitEquipment('wifi_colokan');
    FURNITURE_CACHE.lampion_peranakan = bake32BitEquipment('lampion_peranakan');
    FURNITURE_CACHE.tanaman_monstera = bake32BitEquipment('tanaman_monstera');
    FURNITURE_CACHE.booth_ojol = bake32BitEquipment('booth_ojol');
    FURNITURE_CACHE.mesin_roaster = bake32BitEquipment('mesin_roaster');
    FURNITURE_CACHE.sistem_pos_qris = bake32BitEquipment('sistem_pos_qris');
    FURNITURE_CACHE.cctv_keamanan = bake32BitEquipment('cctv_keamanan');
  }
  return FURNITURE_CACHE;
}

// ============================================================
// 3. COZY STARDEW-STYLE PIXEL CHIBI FALLBACK CHARACTER RENDERER
//    Warm Espresso Outlines (#2A1A14), Stepped 4-Frame Pixel Walk Cycle (~56-60px tall at scale=0.92),
//    automatically bypassed whenever a full-body sprite sheet is registered in spriteSheetEngine.js!
// ============================================================

export function getSteppedWalkFrame(walkPhase, seated = false) {
  if (seated || !walkPhase) return 0;
  return ((Math.floor(Math.abs(walkPhase) * 1.45) % 4) + 4) % 4;
}

export function drawDetailedCharacter(ctx, x, y, opts = {}) {
  const {
    shirt = '#4ea8de',
    pants = '#353A48',
    skin = '#EAB991',
    hair = '#2A1A14',
    apron = false,
    apronColor = '#7A4A28',
    hijab = null,
    helmet = false,
    glasses = false,
    mustache = false,
    carryingCup = false,
    holdingLiveCam = false,
    personaId = null,
    profile = false,
    sprint = false,
    seated = false,
    walkPhase = 0,
    scale = 1.0
  } = opts;

  // Discrete 4-frame stepped pixel walk cycle (NO slippery Math.sin leg sliding!)
  const stepFrame = getSteppedWalkFrame(walkPhase, seated);
  const stepStride = stepFrame === 1 ? 1 : stepFrame === 3 ? -1 : 0; // -1, 0, +1
  const bob = seated ? 0 : (stepFrame === 1 || stepFrame === 3 ? (sprint ? 3 : 2) : 0);

  const px = (rx, ry, rw, rh, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(rx), Math.round(ry), Math.round(rw), Math.round(rh));
  };
  const outlinedBox = (rx, ry, rw, rh, fill, out = '#2A1A14') => {
    px(rx - 1, ry - 1, rw + 2, rh + 2, out);
    px(rx, ry, rw, rh, fill);
  };

  const outline = '#2A1A14';
  const isBroad = personaId === 'ormas_boss';
  const bodyW = isBroad ? 18 : 16;
  const halfW = Math.round(bodyW / 2);
  const shoeCol =
    personaId === 'mahasiswa'
      ? '#C93B3B'
      : personaId === 'ormas_boss' || personaId === 'bryan_rival' || personaId === 'mafia_boss'
        ? '#262432'
        : '#4A2B18';
  const sleeveCol =
    personaId === 'ojol' || helmet
      ? '#1E6B45'
      : personaId === 'bryan_rival'
        ? '#262836'
        : personaId === 'mafia_boss'
          ? '#2D3242'
          : personaId === 'ratna_bank'
            ? '#24385A'
            : shirt;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y - bob * scale + (seated ? 7 * scale : 0)));
  ctx.scale(scale, scale);

  // 1. Soft Tinted Espresso Ground Contact Shadow
  if (!seated) {
    ctx.fillStyle = 'rgba(42, 26, 20, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, Math.round(2 + bob), 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. STEPPED PIXEL CHIBI LEGS (Compact & readable Stardew proportions)
  const hipY = seated ? -13 : -17;
  const leftFootDy = seated ? 0 : (stepStride === 1 ? -2 : stepStride === -1 ? 1 : 0);
  const rightFootDy = seated ? 0 : (stepStride === -1 ? -2 : stepStride === 1 ? 1 : 0);
  const leftFootDx = profile ? (stepStride * (sprint ? 4 : 3)) : 0;
  const rightFootDx = profile ? (-stepStride * (sprint ? 4 : 3)) : 0;

  // Left & right chunky pixel legs
  if (seated) {
    outlinedBox(-6, hipY, 5, 9, pants, outline);
    outlinedBox(1, hipY, 5, 9, pants, outline);
    outlinedBox(-6, hipY + 8, 5, 4, shoeCol, outline);
    outlinedBox(1, hipY + 8, 5, 4, shoeCol, outline);
  } else {
    outlinedBox(-6 + leftFootDx, hipY + leftFootDy, 5, 12, pants, outline);
    outlinedBox(1 + rightFootDx, hipY + rightFootDy, 5, 12, pants, outline);
    // Shading on back/inner trouser edge
    px(-6 + leftFootDx, hipY + leftFootDy, 2, 11, 'rgba(42, 26, 20, 0.22)');
    px(1 + rightFootDx, hipY + rightFootDy, 2, 11, 'rgba(42, 26, 20, 0.22)');
    // Shoes with warm cream sole trim
    outlinedBox(-7 + leftFootDx, -4 + leftFootDy, 6, 4, shoeCol, outline);
    outlinedBox(1 + rightFootDx, -4 + rightFootDy, 6, 4, shoeCol, outline);
    px(-6 + leftFootDx, -1 + leftFootDy, 5, 1, '#E8D5AE');
    px(1 + rightFootDx, -1 + rightFootDy, 5, 1, '#E8D5AE');
  }

  // 3. COZY CHIBI TORSO & EXACT PORTRAIT-MATCHED COSTUMES
  const torsoTop = hipY - 17;
  outlinedBox(-halfW, torsoTop, bodyW, 17, shirt, outline);
  // Warm side cel-shading strip
  px(-halfW, torsoTop, 4, 17, 'rgba(42, 26, 20, 0.18)');
  // Belt + brass buckle
  px(-halfW, hipY - 3, bodyW, 2, '#3B2416');
  px(-2, hipY - 3, 4, 2, '#D9A441');

  if (personaId === 'bryan_rival') {
    px(-halfW, torsoTop, bodyW, 16, '#262836');
    px(-3, torsoTop, 6, 6, '#D94E8A');
    px(-1, torsoTop, 2, 5, '#3B2838');
  } else if (personaId === 'jukir_vest') {
    px(-halfW, torsoTop, bodyW, 15, '#E06D2B');
    px(-3, torsoTop, 6, 5, '#787A68');
    px(-halfW, torsoTop + 8, bodyW, 2, '#E8EEF2');
    px(-halfW, torsoTop + 12, bodyW, 2, '#E8EEF2');
  } else if (personaId === 'ormas_boss') {
    px(-halfW + 1, torsoTop + 2, 5, 4, '#2A1A14');
    px(1, torsoTop + 6, 6, 4, '#2A1A14');
    px(-4, torsoTop + 10, 5, 4, '#6B3F28');
  } else if (personaId === 'mafia_boss' || personaId === 'pekerja') {
    px(-3, torsoTop, 6, 12, '#F4E7CB');
    px(-1, torsoTop + 1, 2, 11, '#A82626');
    px(-1, torsoTop + 7, 2, 1, '#D9A441');
  } else if (personaId === 'ratna_bank') {
    px(-3, torsoTop, 6, 9, '#F4E7CB');
    px(3, torsoTop + 5, 2, 2, '#D9A441');
  } else if (personaId === 'ojol' || helmet) {
    px(-halfW, torsoTop, bodyW, 5, '#262432');
    px(-halfW, torsoTop + 5, bodyW, 2, '#52B788');
    px(0, torsoTop + 1, 1, 14, '#E8D5AE');
  } else if (personaId === 'mahasiswa') {
    px(-3, torsoTop, 6, 14, '#F4E7CB');
    px(-halfW + 1, torsoTop + 2, 2, 12, '#3B4D63');
  } else if (personaId === 'vip_windah') {
    px(-halfW, torsoTop, bodyW, 15, '#262834');
    px(-4, torsoTop + 4, 8, 3, '#E85D5D');
    px(-2, torsoTop + 8, 4, 2, '#F4E7CB');
  } else if (personaId === 'vip_miawaug') {
    px(-halfW, torsoTop, bodyW, 15, '#8C2D46');
    px(-3, torsoTop + 3, 1, 7, '#FAD4A6');
    px(2, torsoTop + 3, 1, 7, '#FAD4A6');
    px(-6, torsoTop + 1, 3, 4, '#2A1A14');
    px(3, torsoTop + 1, 3, 4, '#2A1A14');
  } else if (personaId === 'vip_deankt') {
    px(-halfW, torsoTop, bodyW, 15, '#2E3A4D');
    px(-3, torsoTop, 6, 14, '#F4E7CB');
    px(-3, torsoTop, 1, 14, '#F5B841');
    px(2, torsoTop, 1, 14, '#F5B841');
  } else if (personaId === 'vip_luthfi') {
    px(-halfW, torsoTop, bodyW, 15, '#3B376E');
    px(-3, torsoTop, 6, 14, '#F4E7CB');
    px(-halfW, torsoTop + 12, bodyW, 2, '#8CB8DE');
  } else if (personaId === 'vip_tara') {
    px(-halfW, torsoTop, bodyW, 15, '#A83232');
    px(-4, torsoTop, 8, 15, '#262432');
    px(-4, torsoTop + 4, 8, 2, '#F5B841');
  } else if (personaId === 'vip_arap') {
    px(-halfW, torsoTop, bodyW, 15, '#262432');
    px(-halfW, torsoTop + 12, bodyW, 2, '#D94E8A');
    px(-2, torsoTop + 3, 4, 6, '#D94E8A');
  } else {
    px(-3, torsoTop, 6, 3, '#FFF8E8');
  }

  // Barista Apron / Pak Hok Waistcoat
  if (apron) {
    if (personaId === 'pakhok') {
      outlinedBox(-halfW + 1, torsoTop + 1, bodyW - 2, 14, apronColor, outline);
      px(-2, torsoTop + 1, 4, 6, '#F4E7CB');
      px(-1, torsoTop + 8, 2, 2, '#D9A441');
      px(-1, torsoTop + 12, 2, 2, '#D9A441');
    } else {
      outlinedBox(-halfW + 2, torsoTop + 4, bodyW - 4, 15, apronColor, outline);
      px(-4, torsoTop, 2, 5, apronColor);
      px(2, torsoTop, 2, 5, apronColor);
      px(-4, torsoTop + 4, 2, 2, '#D9A441');
      px(2, torsoTop + 4, 2, 2, '#D9A441');
    }
  }

  // 4. STEPPED PIXEL CHIBI ARMS (Synced opposite to foot step!)
  const lArmY = torsoTop + 2 + (stepStride === -1 ? -1 : stepStride === 1 ? 1 : 0);
  const rArmY = torsoTop + 2 + (stepStride === 1 ? -1 : stepStride === -1 ? 1 : 0);
  outlinedBox(-halfW - 4, lArmY, 4, 10, sleeveCol, outline);
  px(-halfW - 4, lArmY + 8, 4, 3, skin);
  outlinedBox(halfW, rArmY, 4, 10, sleeveCol, outline);
  px(halfW, rArmY + 8, 4, 3, skin);

  // 5. EXPRESSIVE STARDEW PIXEL CHIBI HEAD (~20x19px — warm, readable, charming!)
  const headTop = torsoTop - 19;
  const headW = 20;
  const headH = 18;

  // Back hair / Hijab drape
  if (hijab) {
    outlinedBox(-11, headTop - 1, 22, 21, hijab, outline);
    outlinedBox(-9, torsoTop - 1, 18, 6, hijab, outline);
    px(2, torsoTop + 1, 2, 2, '#F5B841'); // hijab pin
  } else if (personaId === 'ratna_bank') {
    outlinedBox(-13, headTop + 6, 5, 6, hair, outline);
    outlinedBox(-11, headTop - 1, 22, 18, hair, outline);
  } else if (!helmet) {
    outlinedBox(-11, headTop - 1, 22, 16, hair, outline);
  }

  // Rounded pixel face
  outlinedBox(-9, headTop + 3, headW - 2, headH - 3, skin, outline);
  // Warm cheek shadow + cozy blush dots
  px(-9, headTop + 4, 3, 13, 'rgba(165, 92, 54, 0.2)');
  px(-7, headTop + 12, 2, 1, 'rgba(232, 120, 100, 0.42)');
  px(5, headTop + 12, 2, 1, 'rgba(232, 120, 100, 0.42)');

  // Crisp pixel eyes
  const eyeY = headTop + 9;
  const eyeLeftX = profile ? -2 : -5;
  const eyeRightX = profile ? 4 : 3;
  px(eyeLeftX, eyeY, 2, 3, outline);
  px(eyeLeftX, eyeY, 1, 1, '#FFF8E8');
  px(eyeRightX, eyeY, 2, 3, outline);
  px(eyeRightX, eyeY, 1, 1, '#FFF8E8');

  // Eyewear (Shades / Glasses)
  if (personaId === 'bryan_rival' || personaId === 'mafia_boss' || personaId === 'vip_critic' || personaId === 'vip_arap') {
    px(eyeLeftX - 2, eyeY - 1, 6, 4, '#1D1D2E');
    px(eyeRightX - 2, eyeY - 1, 6, 4, '#1D1D2E');
    px(eyeLeftX + 4, eyeY, Math.max(1, eyeRightX - eyeLeftX - 6), 1, outline);
    px(eyeLeftX - 1, eyeY, 2, 1, '#8CB8DE');
    px(eyeRightX - 1, eyeY, 2, 1, '#8CB8DE');
  } else if (glasses || personaId === 'ratna_bank') {
    const gCol = personaId === 'engkong' || personaId === 'pakhok' ? '#6E7DA2' : '#4A2B18';
    ctx.strokeStyle = gCol;
    ctx.lineWidth = 1;
    ctx.strokeRect(eyeLeftX - 2, eyeY - 1, 5, 4);
    ctx.strokeRect(eyeRightX - 1, eyeY - 1, 5, 4);
    px(eyeLeftX + 3, eyeY, Math.max(1, eyeRightX - eyeLeftX - 4), 1, gCol);
  }

  // Mustache / Warm smile
  const mx = profile ? 2 : 0;
  if (mustache) {
    px(mx - 4, headTop + 13, 8, 2, hair);
  } else {
    px(mx - 2, headTop + 14, 4, 1, '#8C4332');
  }

  // Front Hair Bangs / Helmet / Cap / Beanie / Beret
  if (helmet || personaId === 'ojol') {
    outlinedBox(-11, headTop - 2, 22, 11, '#2E8B57', outline);
    px(-9, headTop - 1, 14, 3, '#52B788');
    outlinedBox(-8, headTop + 6, 16, 4, 'rgba(186, 238, 206, 0.8)', outline);
  } else if (hijab) {
    outlinedBox(-10, headTop - 1, 20, 6, hijab, outline);
    px(-6, headTop, 10, 2, 'rgba(255, 241, 201, 0.2)');
  } else {
    outlinedBox(-10, headTop - 2, 20, 8, hair, outline);
    px(-8, headTop + 5, 4, 3, hair);
    px(-1, headTop + 5, 4, 3, hair);
    px(5, headTop + 5, 4, 3, hair);
    px(-6, headTop, 11, 2, 'rgba(255, 241, 201, 0.24)');

    if (personaId === 'jukir_vest' || personaId === 'vip_tara') {
      outlinedBox(-10, headTop - 3, 20, 6, personaId === 'vip_tara' ? '#262432' : '#2E3A4D', outline);
      outlinedBox(profile ? 0 : -4, headTop + 1, 13, 3, personaId === 'vip_tara' ? '#C93B3B' : '#2E3A4D', outline);
    } else if (personaId === 'vip_arap') {
      outlinedBox(-10, headTop - 4, 20, 8, '#262432', outline);
      px(-10, headTop + 2, 20, 2, '#D94E8A');
    } else if (personaId === 'ormas_boss' || personaId === 'vip_critic') {
      outlinedBox(-11, headTop - 4, 22, 6, '#A82626', outline);
      px(4, headTop - 2, 3, 3, '#F5B841');
    }
  }

  // 6. HELD PROPS (Coffee Cup, Engkong Cane, VIP Gimbal Ring-Light!)
  if (personaId === 'engkong') {
    px(-halfW - 4, lArmY + 8, 2, 22, '#6B3F28');
    px(-halfW - 5, lArmY + 8, 4, 2, '#A86E3E');
  }
  if (carryingCup) {
    outlinedBox(halfW + 1, rArmY + 3, 7, 6, '#F4E7CB', outline);
    px(halfW + 2, rArmY + 5, 5, 2, '#2E7D63');
    px(halfW + 3, rArmY, 1, 2, '#FFF1C9');
  }
  if (holdingLiveCam) {
    const gx = -halfW - 5;
    const gy = lArmY - 10;
    px(gx + 2, gy + 8, 2, 10, '#4A5568');
    outlinedBox(gx - 2, gy - 1, 8, 10, '#8CB8DE', outline);
    px(gx + 3, gy + 1, 2, 2, '#C93B3B');
    ctx.fillStyle = 'rgba(255, 241, 201, 0.36)';
    ctx.fillRect(gx - 4, gy - 3, 12, 14);
  }

  ctx.restore();
}
