// KOHPITIAM — Single Source of Truth for Kopitiam Floorplan, Navigation Grid, Landmarks & Staff Spots
// Pure leaf module (0 imports) shared by kopitiamCanvas.js, simulation.js, gameData.js & interiorTab.js.

export const CANVAS_SIZE = {
  width: 960,
  height: 580
};

// Safe Non-Overlapping 7x3 Floorplan Grid STRICTLY inside tiled floor (x: 114..842, y: 278..404 -> 42px per row!)
// Above front wooden partition (y=413) & below counter plaques (y=258) — ZERO wall/door/plant clipping!
export const FLOOR_GRID = {
  cols: 7,
  rows: 3,
  originX: 114,
  originY: 278,
  cellW: 104,
  cellH: 42
};

export const FLOOR_GRID_COLS = FLOOR_GRID.cols;
export const FLOOR_GRID_ROWS = FLOOR_GRID.rows;
export const GRID_ORIGIN_X = FLOOR_GRID.originX;
export const GRID_ORIGIN_Y = FLOOR_GRID.originY;
export const GRID_CELL_W = FLOOR_GRID.cellW;
export const GRID_CELL_H = FLOOR_GRID.cellH;

// Unified Service Counter (Coffee Brewing + Cashier + Take-Out ALL in one cohesive bar!)
export const UNIFIED_COUNTER_POS = { x: 148, y: 268 };
export const COUNTER_POS = UNIFIED_COUNTER_POS;
export const TAKEOUT_POS = UNIFIED_COUNTER_POS;

export const DOOR_POS = { x: 480, y: 526 };
export const CAT_POS = { x: 356, y: 402 }; // Strictly on interior jade tiles (NEVER floats on potted plants!)
export const FOYER_Y = 406;               // Strictly INSIDE the shop (above front wooden wall at y=413!)
export const CORRIDOR_Y = UNIFIED_COUNTER_POS.y;
export const LEFT_AISLE_X = 76;
export const RIGHT_AISLE_X = 884;

// Core family characters behind the counters (positioned so faces & torsos sit clearly above y=198..200 counter edge)
export const AWEN_POS = { x: 156, y: 210, tagY: 136 };
export const PAKHOK_POS = { x: 860, y: 204, tagY: 130 };

// Collision-Free 2D Walkability Grid STRICTLY INSIDE tiled interior (x:62..894, y:268..408 — NEVER touches front wall y>=413!)
// Aligned cleanly with 7x3 floorplan (rows at y=299, 341, 383 -> open walkable lanes at y=268, 320, 362, 404!)
export const NAV_GRID = {
  originX: 62,
  originY: CORRIDOR_Y,
  stepX: 26,
  stepY: 14,
  cols: 33,
  rows: 11
};

export const NAV_ORIGIN_X = NAV_GRID.originX;
export const NAV_ORIGIN_Y = NAV_GRID.originY;
export const NAV_STEP_X = NAV_GRID.stepX;
export const NAV_STEP_Y = NAV_GRID.stepY;
export const NAV_COLS = NAV_GRID.cols;
export const NAV_ROWS = NAV_GRID.rows;

// 10 Strictly Non-Overlapping Single-File Queue Slots along y=CORRIDOR_Y (54px apart, clear of tables & Meja Pembukuan!)
export const QUEUE_SLOT_COUNT = 10;
export const QUEUE_SLOT_SPACING = 54;
export const QUEUE_SLOTS_X = Array.from(
  { length: QUEUE_SLOT_COUNT },
  (_, i) => UNIFIED_COUNTER_POS.x + i * QUEUE_SLOT_SPACING
);

// Staff stations supporting all 7+ hired employees (never clips off-screen or disappears after slot 5!)
export const STAFF_SPOTS = [
  { zone: 'left', x: 96, y: 210, tagY: 120 },    // Slot 0 (e.g. Kak Siti) cleanly left of Awen
  { zone: 'right', x: 804, y: 204, tagY: 118 },  // Slot 1 behind right wooden counter, clear of Pak Hok (860)
  { zone: 'floor', x: 468, y: 252, tagY: 180 },  // Slot 2 floor host center along lower jade wall
  { zone: 'floor', x: 392, y: 252, tagY: 180 },  // Slot 3 floor host left-center
  { zone: 'floor', x: 544, y: 252, tagY: 180 },  // Slot 4 floor host right-center
  { zone: 'floor', x: 330, y: 252, tagY: 180 },  // Slot 5 floor host near pastry return bar (clear of x<=314)
  { zone: 'floor', x: 616, y: 252, tagY: 180 },  // Slot 6 floor host right back-wall (clear of right counter x>=782)
  { zone: 'floor', x: 688, y: 252, tagY: 180 }   // Slot 7 extra floor host headroom
];

export function getStaffSpot(index) {
  if (index >= 0 && index < STAFF_SPOTS.length) {
    return STAFF_SPOTS[index];
  }
  const extra = Math.max(0, index - STAFF_SPOTS.length);
  const x = Math.min(744, 344 + (extra % 6) * 76);
  const y = 256 + Math.floor(extra / 6) * 14;
  return { zone: 'floor', x, y, tagY: y - 72 };
}

export function gridToCanvasCenter(col, row) {
  return {
    x: FLOOR_GRID.originX + col * FLOOR_GRID.cellW + FLOOR_GRID.cellW / 2,
    y: FLOOR_GRID.originY + row * FLOOR_GRID.cellH + FLOOR_GRID.cellH / 2
  };
}

export function canvasToGrid(mx, my) {
  const col = Math.floor((mx - FLOOR_GRID.originX) / FLOOR_GRID.cellW);
  const row = Math.floor((my - FLOOR_GRID.originY) / FLOOR_GRID.cellH);
  if (col < 0 || col >= FLOOR_GRID.cols || row < 0 || row >= FLOOR_GRID.rows) return null;
  return { col, row };
}

export function getChairCanvasPos(slot) {
  const base = gridToCanvasCenter(slot.col, slot.row);
  if (slot.itemId === 'meja_komunal') {
    return {
      x: base.x + (slot.subIndex === 0 ? -30 : 30),
      y: base.y + 11
    };
  }
  if (slot.itemId === 'sofa_vintage') {
    return {
      x: base.x + (base.x < 480 ? -14 : 14),
      y: base.y + 7
    };
  }
  if (slot.itemId === 'meja_bar_jendela') {
    return {
      x: base.x + (base.x < 480 ? -26 : 26),
      y: base.y + 11
    };
  }
  return {
    x: base.x + (base.x < 480 ? -27 : 27),
    y: base.y + 11
  };
}

export function getTableSlotCanvasPos(slot) {
  const base = gridToCanvasCenter(slot.col, slot.row);
  if (slot.totalSub === 2) {
    return {
      x: base.x + (slot.subIndex === 0 ? -24 : 24),
      y: base.y
    };
  }
  return base;
}
