#!/usr/bin/env node
/**
 * KOHPITIAM — Pixel Art Atlas Baker (Web pixelArtAtlas.js -> Godot PNGs + atlas_manifest.json)
 *
 * STRICTLY READ-ONLY on ../kohpitiam/js/render/pixelArtAtlas.js
 * Renders every UI icon, 32-bit ingredient icon, 32-bit menu icon, 32-bit furniture/equipment sprite,
 * and 6 VIP YouTuber portraits via real Chromium/Edge HTML5 Canvas2D for 100% pixel-exact Web parity.
 *
 * Output:
 *   kohpitiam_godot/assets/baked/ui/<id>.png          (45 icons, 16x16)
 *   kohpitiam_godot/assets/baked/ingredients/<id>.png (6 items, 76x76)
 *   kohpitiam_godot/assets/baked/menus/<id>.png       (16 items, 80x80)
 *   kohpitiam_godot/assets/baked/furniture/<id>.png   (18 items, 80x74 / 96x72 / 112x74)
 *   kohpitiam_godot/assets/baked/vip/<id>.png         (6 VIP portraits, 128x128)
 *   kohpitiam_godot/assets/baked/atlas_manifest.json
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GODOT_ROOT = path.resolve(__dirname, '..');
const WEB_ATLAS_PATH = path.resolve(GODOT_ROOT, '..', 'kohpitiam', 'js', 'render', 'pixelArtAtlas.js');
const CATALOGS_PATH = path.join(GODOT_ROOT, 'data', 'catalogs.json');
const BAKED_ROOT = path.join(GODOT_ROOT, 'assets', 'baked');

function findBrowserExecutable() {
  const candidates = [
    process.env.KOHPITIAM_BROWSER,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  for (const exe of candidates) {
    if (fs.existsSync(exe)) return exe;
  }
  throw new Error('No Chromium/Edge executable found. Set KOHPITIAM_BROWSER env var.');
}

function parsePngDimensions(buf) {
  if (buf.length < 24) return { width: 0, height: 0 };
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function main() {
  if (!fs.existsSync(WEB_ATLAS_PATH)) {
    throw new Error(`Read-only source not found: ${WEB_ATLAS_PATH}`);
  }
  if (!fs.existsSync(CATALOGS_PATH)) {
    throw new Error(`Catalog JSON not found: ${CATALOGS_PATH}`);
  }

  const atlasSource = fs.readFileSync(WEB_ATLAS_PATH, 'utf8');
  const catalogs = JSON.parse(fs.readFileSync(CATALOGS_PATH, 'utf8'));

  const ingredientIds = (catalogs.ingredients || []).map((x) => x.id);
  const menuIds = (catalogs.menus || []).map((x) => x.id);
  const furnitureIds = (catalogs.furniture_catalog || []).map((x) => x.id);
  const vipIds = (catalogs.vip_streamers || []).map((x) => x.id);

  // Convert ES module exports to plain declarations in memory (never modifies ../kohpitiam/)
  const inlinedSource = atlasSource
    .replace(/^export\s+(const|let|var|function)\s+/gm, '$1 ')
    .replace(/<\/script>/gi, '<\\/script>');

  const browserExe = findBrowserExecutable();
  const tmpBase = path.join(GODOT_ROOT, '.godot');
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(tmpBase, '_bake_tmp_'));
  const userDataDir = path.join(tmpDir, 'profile');
  const harnessPath = path.join(tmpDir, 'bake_harness.html');

  try {
    const configJson = JSON.stringify({ ingredientIds, menuIds, furnitureIds, vipIds });

    const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>KOHPITIAM Atlas Baker</title></head>
<body>
<script id="atlas-output" type="application/json"></script>
<script>
(function() {
  try {
    const Image = undefined;
    ${inlinedSource}

    const cfg = ${configJson};
    const out = { ui: {}, ingredients: {}, menus: {}, furniture: {}, vip: {} };

    // 1. UI Icons (16x16)
    const uiIds = Array.isArray(PIXEL_UI_ICON_IDS) ? PIXEL_UI_ICON_IDS : [];
    for (const id of uiIds) {
      const url = getPixelUiIconUrl(id);
      if (url && url.startsWith('data:image/png;base64,')) {
        out.ui[id] = url.slice('data:image/png;base64,'.length);
      }
    }

    // 2. Ingredient Icons (76x76)
    for (const id of cfg.ingredientIds) {
      const url = getIngredientIconUrl(id);
      if (url && url.startsWith('data:image/png;base64,')) {
        out.ingredients[id] = url.slice('data:image/png;base64,'.length);
      }
    }

    // 3. Menu Icons (80x80)
    for (const id of cfg.menuIds) {
      const url = getMenuIconUrl(id);
      if (url && url.startsWith('data:image/png;base64,')) {
        out.menus[id] = url.slice('data:image/png;base64,'.length);
      }
    }

    // 4. Furniture & Kitchen Equipment Sprites
    const furnAtlas = getAtlas();
    const allFurnIds = Array.from(new Set([...cfg.furnitureIds, ...Object.keys(furnAtlas || {})]));
    for (const id of allFurnIds) {
      const url = getFurniturePreviewUrl(id);
      if (url && url.startsWith('data:image/png;base64,')) {
        out.furniture[id] = url.slice('data:image/png;base64,'.length);
      }
    }

    // 5. 6 VIP YouTuber Portraits (128x128 from 64x64 2x nearest-neighbor)
    for (const id of cfg.vipIds) {
      const cv = getArtImage('portrait_' + id);
      if (cv && typeof cv.toDataURL === 'function') {
        const url = cv.toDataURL('image/png');
        if (url && url.startsWith('data:image/png;base64,')) {
          out.vip[id] = url.slice('data:image/png;base64,'.length);
        }
      }
    }

    document.getElementById('atlas-output').textContent = JSON.stringify({ ok: true, data: out });
  } catch (err) {
    document.getElementById('atlas-output').textContent = JSON.stringify({ ok: false, error: String(err && err.stack ? err.stack : err) });
  }
})();
</script>
</body>
</html>`;

    fs.writeFileSync(harnessPath, html, 'utf8');

    const res = spawnSync(
      browserExe,
      [
        '--headless',
        '--no-sandbox',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        `--user-data-dir=${userDataDir}`,
        '--dump-dom',
        pathToFileURL(harnessPath).href,
      ],
      {
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
        timeout: 20000,
      }
    );

    const dom = String(res.stdout || '');
    const match = dom.match(/<script id="atlas-output" type="application\/json">([\s\S]*?)<\/script>/i);
    if (!match || !match[1]) {
      throw new Error(
        `Failed to extract baked JSON payload (status=${res.status}, signal=${res.signal}, stdoutLen=${dom.length}, err=${res.error}). stderr tail: ${String(res.stderr || '').slice(-400)}`
      );
    }

    const parsed = JSON.parse(match[1]);
    if (!parsed.ok) {
      throw new Error(`Headless baker failed: ${parsed.error}`);
    }

    const categories = ['ui', 'ingredients', 'menus', 'furniture', 'vip'];
    fs.mkdirSync(BAKED_ROOT, { recursive: true });

    const manifest = {
      generator: 'tools/bake_pixel_atlas.mjs',
      source: '../kohpitiam/js/render/pixelArtAtlas.js',
      source_sha256: crypto.createHash('sha256').update(atlasSource).digest('hex'),
      filter: 'nearest',
      counts: {},
      total_assets: 0,
      assets: {
        ui: {},
        ingredients: {},
        menus: {},
        furniture: {},
        vip: {},
      },
    };

    for (const cat of categories) {
      const catDir = path.join(BAKED_ROOT, cat);
      fs.mkdirSync(catDir, { recursive: true });
      const entries = parsed.data[cat] || {};
      const ids = Object.keys(entries).sort();
      manifest.counts[cat] = ids.length;
      manifest.total_assets += ids.length;

      for (const id of ids) {
        const pngBuf = Buffer.from(entries[id], 'base64');
        const dims = parsePngDimensions(pngBuf);
        if (dims.width <= 0 || dims.height <= 0) {
          throw new Error(`Invalid PNG dimensions for ${cat}/${id}`);
        }
        const outPath = path.join(catDir, `${id}.png`);
        fs.writeFileSync(outPath, pngBuf);
        const resPath = `res://assets/baked/${cat}/${id}.png`;
        manifest.assets[cat][id] = {
          path: resPath,
          width: dims.width,
          height: dims.height,
          bytes: pngBuf.length,
          sha256: crypto.createHash('sha256').update(pngBuf).digest('hex'),
        };
      }
    }

    const manifestPath = path.join(BAKED_ROOT, 'atlas_manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

    console.log('=== KOHPITIAM PIXEL ATLAS BAKE COMPLETE ===');
    console.log(`Source: ${WEB_ATLAS_PATH}`);
    console.log(`Output: ${BAKED_ROOT}`);
    for (const cat of categories) {
      console.log(`  - ${cat}: ${manifest.counts[cat]} PNGs`);
    }
    console.log(`Total baked PNGs: ${manifest.total_assets}`);
    console.log(`Manifest: ${manifestPath}`);
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore transient lock
    }
  }
}

main();
