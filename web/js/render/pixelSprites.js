// KOHPITIAM — Unified 32-Bit Portrait & Character Renderer

import {
  drawDetailedCharacter,
  drawExpressivePortrait
} from './pixelArtAtlas.js';

export function drawPortrait(canvas, key, emotion = 'neutral') {
  drawExpressivePortrait(canvas, key, emotion, false, false);
}

export function drawPixelCharacter(ctx, x, y, opts = {}) {
  drawDetailedCharacter(ctx, x, y, opts);
}
