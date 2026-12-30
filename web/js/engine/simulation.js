// KOHPITIAM — Phase 3 Real-Time Operational Simulation (Dynamic Placed Furniture + Employee Stats)

import { OPS_BOOST_BALANCE } from '../config/balanceConfig.js';
import { BUSINESS_POLICIES, MENUS, PERSONAS, SUPPLIER_TIERS, VIP_STREAMERS, WEATHER_TYPES } from '../data/gameData.js';
import {
  calculateMenuHPP,
  computeSatisfactionIndex,
  formatRp,
  getBondEffects,
  getDayConfig,
  getFurnitureEffects,
  getMenuIngredientUsage,
  getTableCapacity,
  getTeamStats,
  recordCashTransaction
} from './state.js';
import {
  CAT_POS,
  CORRIDOR_Y,
  DOOR_POS,
  FOYER_Y,
  LEFT_AISLE_X,
  NAV_COLS,
  NAV_ORIGIN_X,
  NAV_ORIGIN_Y,
  NAV_ROWS,
  NAV_STEP_X,
  NAV_STEP_Y,
  QUEUE_SLOTS_X,
  RIGHT_AISLE_X,
  UNIFIED_COUNTER_POS,
  getChairCanvasPos,
  getStaffSpot,
  getTableSlotCanvasPos,
  gridToCanvasCenter
} from '../config/layoutConfig.js';
import { sfx } from './audio.js';

export class OperationalSimulation {
  constructor(state, callbacks = {}) {
    this.state = state;
    this.dayCfg = getDayConfig(state.day, state);
    this.weather = WEATHER_TYPES[this.dayCfg.weather] || WEATHER_TYPES.normal;
    this.furnEff = getFurnitureEffects(state);
    this.team = getTeamStats(state);
    this.bondFx = getBondEffects(state);

    this.onLog = callbacks.onLog || (() => {});
    this.onUpdateHud = callbacks.onUpdateHud || (() => {});
    this.onFinishDay = callbacks.onFinishDay || (() => {});
    this.onAchievementEvent = callbacks.onAchievementEvent || (() => {});

    this.gameMinutes = 6 * 60 + 30; // 06:30
    this.closeMinutes = this.dayCfg.closeHour * 60;
    this.speed = 1;
    this.pauseLocks = new Set();
    this.paused = false;
    this.finished = false;

    this.customers = [];
    this.popups = [];
    this.confetti = [];
    this.comboStreak = 0;
    this.maxCombo = 0;
    this.vipSpawnedToday = false;
    this.vipAfternoonSpawned = false;
    this.activeStreamer = null;
    this.viralStreamerLabel = '';
    this.viralBoostMinutes = 0;
    this.mochiCooldown = 0;
    this.mochiHearts = 0;
    this.baristaBoostLeft = 0;
    this.baristaBoostCooldown = 0;
    this.focusedCustomerId = null;
    this.activeCutIn = null; // Persona 5 / Shokugeki Anime Cut-In during live service!
    this.rushCutInShown = false;
    const totalSlots = Math.max(1, this.furnEff.tableSlots.length);
    this.tables = new Array(totalSlots).fill(null);
    this.tableCoins = new Array(totalSlots).fill(0);
    this.spawnTimer = 0.7;
    this.nextId = 1;
    this.simTime = 0;
    this.navBlocked = this.buildNavGrid();
    this.awenState = 'idle';
    this.awenServeTimer = 0;
    this.awenOrderIcon = '';
    this.staffActors = this.initStaffActors();

    this.onLog(
      `Kedai dibuka! Cuaca: ${this.weather.icon} ${this.weather.name} • ${this.furnEff.totalSeats} kursi • ${state.employees.length} staf.`,
      'good'
    );
  }

  acquirePause(reason = 'manual') {
    this.pauseLocks.add(reason);
    this.paused = true;
    return this.paused;
  }

  releasePause(reason = 'manual') {
    this.pauseLocks.delete(reason);
    this.paused = this.pauseLocks.size > 0;
    return this.paused;
  }

  isPausedBy(reason) {
    return this.pauseLocks.has(reason);
  }

  getFormattedClock() {
    const h = Math.floor(this.gameMinutes / 60);
    const m = Math.floor(this.gameMinutes % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  addPopup(x, y, text, color = '#ffd166') {
    let py = y;
    for (const p of this.popups) {
      if (Math.abs(p.x - x) < 42 && Math.abs(p.y - py) < 20) {
        py -= 18;
      }
    }
    this.popups.push({ x, y: py, text, color, life: 1.35, maxLife: 1.35 });
  }

  update(rawDt) {
    if (this.paused || this.finished) return;
    const dt = rawDt * this.speed;
    this.simTime += dt;
    this.gameMinutes += dt * 15;
    if (this.viralBoostMinutes > 0) this.viralBoostMinutes = Math.max(0, this.viralBoostMinutes - dt * 15);
    if (this.mochiCooldown > 0) this.mochiCooldown = Math.max(0, this.mochiCooldown - dt);
    if (this.mochiHearts > 0) this.mochiHearts = Math.max(0, this.mochiHearts - dt);
    if (this.baristaBoostLeft > 0) {
      this.baristaBoostLeft = Math.max(0, this.baristaBoostLeft - dt);
      if (this.baristaBoostLeft <= 0) {
        this.focusedCustomerId = null;
      }
    } else if (this.baristaBoostCooldown > 0) {
      this.baristaBoostCooldown = Math.max(0, this.baristaBoostCooldown - dt);
    }
    if (this.activeCutIn) {
      this.activeCutIn.elapsed += rawDt; // Always play cut-in smoothly at real-time 60fps!
      if (this.activeCutIn.elapsed >= this.activeCutIn.duration) {
        this.activeCutIn = null;
      }
    }

    if (!this.rushCutInShown && this.isRushHour()) {
      this.rushCutInShown = true;
      this.triggerAnimeCutIn('awen', 'JAM SIBUK!!', '⚡ RUSH HOUR FEVER • SEDUH KILAT!', '#ffd166', '#9a3412', '#450a0a');
    }

    // Spawn Iconic Indonesian Gaming YouTubers arriving WHILE LIVESTREAMING!
    // Morning stream around 09:30 (Story & Endless), plus a 2nd afternoon stream at 14:15 in Endless Mode!
    if (!this.vipSpawnedToday && this.gameMinutes >= 9 * 60 + 25 && this.gameMinutes < this.closeMinutes - 45) {
      this.vipSpawnedToday = true;
      this.spawnCustomer(true);
    }
    if (
      this.state.mode === 'sandbox' &&
      !this.vipAfternoonSpawned &&
      this.gameMinutes >= 14 * 60 + 15 &&
      this.gameMinutes < this.closeMinutes - 50
    ) {
      this.vipAfternoonSpawned = true;
      this.spawnCustomer(true);
    }

    if (this.gameMinutes < this.closeMinutes) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnCustomer(false);
        this.spawnTimer = this.computeNextSpawnDelay();
      }
    }

    this.updateCustomers(dt);
    this.updateStaffActors(dt);
    this.updatePopups(dt);
    this.updateConfetti(dt);

    // Dynamic Live Operations OST: Streamer Signature BGM -> Rush/Viral Fever -> Cozy Daytime Kopitiam!
    const liveVip = this.customers.find((c) => c.isVip && c.state !== 'gone');
    if (liveVip && liveVip.vipData?.bgmTrack) {
      sfx.playTrack(liveVip.vipData.bgmTrack);
    } else if (this.viralBoostMinutes > 0 || (this.isRushHour && this.isRushHour())) {
      sfx.playTrack('ops_rush');
    } else {
      sfx.playTrack('ops');
    }

    const activeCustomers = this.customers.filter((c) => c.state !== 'gone');
    if (this.gameMinutes >= this.closeMinutes && (activeCustomers.length === 0 || this.gameMinutes >= this.closeMinutes + 45)) {
      this.collectAllRemainingCoins();
      this.finished = true;
      computeSatisfactionIndex(this.state.dailyLedger, this.state);
      this.onFinishDay();
    }
  }

  fastForwardToClose() {
    if (this.finished) return;
    let safety = 0;
    const prevSpeed = this.speed;
    this.paused = false;
    this.speed = 1;
    while (!this.finished && safety < 2400) {
      this.update(0.18);
      safety++;
    }
    this.speed = prevSpeed;
  }

  computeNextSpawnDelay() {
    const hour = this.gameMinutes / 60;
    let baseDelay = 0.62;
    if ((hour >= 7 && hour <= 9) || (hour >= 11.5 && hour <= 13.5)) {
      baseDelay = 0.44;
    }

    baseDelay /= 1 + this.furnEff.trafficBonus + this.furnEff.takeOutBoost * 0.45 + (this.bondFx?.rivalCrossTrafficBonus || 0);
    if (this.state.dayModifiers.bryanBannerPenalty && hour < 10.5) baseDelay *= 1.35;
    if (this.state.dayModifiers.bannerWinBoost && hour < 10.5) baseDelay *= 0.84;
    if (this.state.dayModifiers.ormasBanner) baseDelay *= 1.45;
    if (this.state.campaigns?.endorse_ojol > 0) baseDelay *= 0.72;
    if (this.state.campaigns?.brosur_kampus > 0) baseDelay *= 0.85;
    if (this.state.dayModifiers.promoEsKampus) baseDelay *= 0.72;
    if (this.state.dayModifiers.bundleBoost && hour < 10) baseDelay *= 0.85;
    if (this.state.dayModifiers.flashViralBoost) baseDelay *= 0.66;
    if (this.state.dayModifiers.flashViralPenalty) baseDelay *= 1.24;
    if (this.viralBoostMinutes > 0) baseDelay *= 0.68;

    // Hardcore Endless / Sandbox mode ramps customer pressure every week!
    if (this.state.mode === 'sandbox') {
      const week = Math.floor((this.state.day - 1) / 7) + 1;
      const rushScale = Math.min(1.55, 1.08 + (week - 1) * 0.1);
      baseDelay /= rushScale;
    }

    const chan = BUSINESS_POLICIES.channelFocus.find((p) => p.id === (this.state.policies?.channelFocus || 'seimbang')) || BUSINESS_POLICIES.channelFocus[0];
    if (chan.trafficMod) baseDelay /= 1 + chan.trafficMod;
    const hh = BUSINESS_POLICIES.happyHour.find((p) => p.id === (this.state.policies?.happyHour || 'normal')) || BUSINESS_POLICIES.happyHour[0];
    if (hour >= 15 && hh.afternoonVolMult > 1) baseDelay /= hh.afternoonVolMult;

    return Math.max(0.24, baseDelay * (0.78 + Math.random() * 0.44));
  }

  isRushHour() {
    const h = this.gameMinutes / 60;
    return (h >= 7.5 && h <= 9.0) || (h >= 11.75 && h <= 13.25);
  }

  pickPersona() {
    const hour = this.gameMinutes / 60;
    const weights = {
      mahasiswa: 25 + (this.state.campaigns?.brosur_kampus > 0 ? 18 : 0) + (this.furnEff.trafficBonus > 0 ? 10 : 0),
      pekerja: hour < 10 ? 45 : 18,
      ojol: hour >= 10.5 ? 34 : 14,
      engkong: 18
    };
    if (this.state.dayModifiers.jukirPenalty) {
      weights.ojol *= 0.5;
      weights.mahasiswa *= 0.65;
    }
    if (this.state.campaigns?.endorse_ojol > 0 || this.furnEff.hasOjolBooth) {
      weights.ojol += 22;
      weights.pekerja += 10;
    }
    const entries = Object.entries(weights);
    const total = entries.reduce((s, [, w]) => s + w, 0);
    let r = Math.random() * total;
    for (const [id, w] of entries) {
      r -= w;
      if (r <= 0) return PERSONAS[id];
    }
    return PERSONAS.mahasiswa;
  }

  pickOrder(persona, isTakeOut) {
    const hour = this.gameMinutes / 60;
    const enabled = MENUS.filter((m) => this.state.enabledMenus[m.id]);

    const scored = enabled
      .map((m) => {
        let score = m.popularity;
        if (persona.prefers.includes(m.id)) score *= 1.85;
        if (m.temp === 'warm') score *= this.weather.warmBoost;
        if (m.temp === 'cold') score *= this.weather.coldBoost;
        if (isTakeOut && m.id === 'es_kopi_susu') score *= 1.6;
        if (this.state.dayModifiers.promoEsKampus && m.id === 'es_kopi_susu') score *= 1.8;

        const price = this.state.menuPrices[m.id] || m.basePrice;
        const ratio = price / m.basePrice;
        if (ratio > 1.05) {
          score *= Math.max(0.2, 1 - (ratio - 1) * persona.priceSensitivity * 1.4);
        } else if (ratio < 0.95) {
          score *= 1.25;
        }

        if (
          this.state.dayModifiers.morningMenuLocked &&
          hour < 10.5 &&
          (m.id === 'es_kopi_susu' || m.id === 'telur_kampung')
        ) {
          score = 0;
        }
        return { menu: m, score };
      })
      .filter((x) => x.score > 0);

    if (scored.length === 0) return null;
    const total = scored.reduce((s, x) => s + x.score, 0);
    let r = Math.random() * total;
    for (const item of scored) {
      r -= item.score;
      if (r <= 0) return item.menu;
    }
    return scored[0].menu;
  }

  hasStockForMenu(menu, isTakeOut) {
    const usage = getMenuIngredientUsage(this.state, menu, isTakeOut);
    for (const [ingId, qty] of Object.entries(usage)) {
      if ((this.state.stock[ingId] || 0) + 1e-9 < qty) return false;
    }
    return true;
  }

  consumeStockForMenu(menu, isTakeOut) {
    const usage = getMenuIngredientUsage(this.state, menu, isTakeOut);
    for (const [ingId, qty] of Object.entries(usage)) {
      const next = Math.max(0, Math.round(((this.state.stock[ingId] || 0) - qty) * 100) / 100);
      this.state.stock[ingId] = next;
    }
  }

  buildNavGrid() {
    const blocked = new Uint8Array(NAV_COLS * NAV_ROWS);
    const placed = this.state.placedFurniture || [];
    for (let gy = 0; gy < NAV_ROWS; gy++) {
      const wy = NAV_ORIGIN_Y + gy * NAV_STEP_Y;
      for (let gx = 0; gx < NAV_COLS; gx++) {
        const wx = NAV_ORIGIN_X + gx * NAV_STEP_X;
        // Keep queue corridor (gy === 0), foyer (gy === NAV_ROWS - 1), and outer aisles always walkable!
        if (gy === 0 || gy === NAV_ROWS - 1 || gx <= 1 || gx >= NAV_COLS - 2) continue;

        // Avoid stepping on Mochi the Kopitiam Cat!
        if (Math.hypot(wx - CAT_POS.x, wy - CAT_POS.y) < 24) {
          blocked[gy * NAV_COLS + gx] = 1;
          continue;
        }
        // Mark every placed furniture center footprint impassable while keeping lanes between rows/cols open!
        for (const f of placed) {
          const fc = gridToCanvasCenter(f.col, f.row);
          if (Math.abs(wx - fc.x) <= 34 && wy >= fc.y - 13 && wy <= fc.y + 11) {
            blocked[gy * NAV_COLS + gx] = 1;
            break;
          }
        }
      }
    }
    return blocked;
  }

  nearestWalkableNode(x, y) {
    let gx0 = Math.max(0, Math.min(NAV_COLS - 1, Math.round((x - NAV_ORIGIN_X) / NAV_STEP_X)));
    let gy0 = Math.max(0, Math.min(NAV_ROWS - 1, Math.round((y - NAV_ORIGIN_Y) / NAV_STEP_Y)));
    if (!this.navBlocked[gy0 * NAV_COLS + gx0]) return { gx: gx0, gy: gy0 };
    let best = { gx: 0, gy: 0 };
    let bestD = Infinity;
    for (let gy = 0; gy < NAV_ROWS; gy++) {
      for (let gx = 0; gx < NAV_COLS; gx++) {
        if (this.navBlocked[gy * NAV_COLS + gx]) continue;
        const d = Math.hypot(NAV_ORIGIN_X + gx * NAV_STEP_X - x, NAV_ORIGIN_Y + gy * NAV_STEP_Y - y);
        if (d < bestD) {
          bestD = d;
          best = { gx, gy };
        }
      }
    }
    return best;
  }

  findFloorPath(sx, sy, ex, ey) {
    const start = this.nearestWalkableNode(sx, sy);
    const goal = this.nearestWalkableNode(ex, ey);
    const total = NAV_COLS * NAV_ROWS;
    const gScore = new Float32Array(total).fill(1e9);
    const fScore = new Float32Array(total).fill(1e9);
    const cameFrom = new Int16Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const open = [];

    const startIdx = start.gy * NAV_COLS + start.gx;
    const goalIdx = goal.gy * NAV_COLS + goal.gx;
    gScore[startIdx] = 0;
    fScore[startIdx] = Math.abs(goal.gx - start.gx) + Math.abs(goal.gy - start.gy);
    open.push(startIdx);

    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let found = false;

    while (open.length > 0) {
      let bestPos = 0;
      for (let i = 1; i < open.length; i++) {
        if (fScore[open[i]] < fScore[open[bestPos]]) bestPos = i;
      }
      const cur = open.splice(bestPos, 1)[0];
      if (cur === goalIdx) {
        found = true;
        break;
      }
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % NAV_COLS;
      const cy = Math.floor(cur / NAV_COLS);

      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= NAV_COLS || ny < 0 || ny >= NAV_ROWS) continue;
        const nIdx = ny * NAV_COLS + nx;
        if (closed[nIdx] || this.navBlocked[nIdx]) continue;
        const tentative = gScore[cur] + 1;
        if (tentative < gScore[nIdx]) {
          cameFrom[nIdx] = cur;
          gScore[nIdx] = tentative;
          fScore[nIdx] = tentative + Math.abs(goal.gx - nx) + Math.abs(goal.gy - ny);
          open.push(nIdx);
        }
      }
    }

    const rawPts = [];
    if (found) {
      let cur = goalIdx;
      while (cur !== -1) {
        const gx = cur % NAV_COLS;
        const gy = Math.floor(cur / NAV_COLS);
        rawPts.push({ x: NAV_ORIGIN_X + gx * NAV_STEP_X, y: NAV_ORIGIN_Y + gy * NAV_STEP_Y });
        cur = cameFrom[cur];
      }
      rawPts.reverse();
    } else {
      rawPts.push({ x: LEFT_AISLE_X, y: sy }, { x: LEFT_AISLE_X, y: ey });
    }

    // Simplify collinear waypoints for silky-smooth cornering!
    const simplified = [];
    for (let i = 0; i < rawPts.length; i++) {
      if (i === 0 || i === rawPts.length - 1) {
        simplified.push(rawPts[i]);
      } else {
        const a = rawPts[i - 1];
        const b = rawPts[i];
        const c = rawPts[i + 1];
        if ((b.x - a.x) * (c.y - b.y) !== (b.y - a.y) * (c.x - b.x)) {
          simplified.push(b);
        }
      }
    }
    const last = simplified[simplified.length - 1];
    if (!last || Math.hypot(last.x - ex, last.y - ey) > 3) {
      simplified.push({ x: ex, y: ey });
    }
    return simplified;
  }

  allocateQueueSlot() {
    const used = new Set(
      this.customers
        .filter((c) => (c.state === 'entering' || c.state === 'queue' || c.state === 'waiting_takeout') && c.queueSlot >= 0)
        .map((c) => c.queueSlot)
    );
    for (let i = 0; i < QUEUE_SLOTS_X.length; i++) {
      if (!used.has(i)) return i;
    }
    return -1;
  }

  advanceQueueLine() {
    const line = this.customers
      .filter((c) => (c.state === 'entering' || c.state === 'queue' || c.state === 'waiting_takeout') && c.queueSlot >= 0)
      .sort((a, b) => a.queueSlot - b.queueSlot);
    line.forEach((c, idx) => {
      if (idx < QUEUE_SLOTS_X.length && c.queueSlot !== idx) {
        c.queueSlot = idx;
        c.targetQueueX = QUEUE_SLOTS_X[idx];
        if (c.state === 'entering' && c.waypoints && c.waypoints.length > 0) {
          c.waypoints[c.waypoints.length - 1] = { x: QUEUE_SLOTS_X[idx], y: CORRIDOR_Y };
        }
      }
    });
  }

  pickVipStreamer() {
    if (!Array.isArray(this.state.visitedVips)) this.state.visitedVips = [];
    // Prioritize Gaming YouTubers who haven't visited yet so player meets Windah, MiawAug, DeanKT, Luthfi, etc.!
    let pool = VIP_STREAMERS.filter((v) => !this.state.visitedVips.includes(v.id));
    if (pool.length === 0) {
      const lastId = this.state.visitedVips[this.state.visitedVips.length - 1];
      this.state.visitedVips = [];
      pool = VIP_STREAMERS.filter((v) => v.id !== lastId);
    }
    const pick = pool[Math.floor(Math.random() * pool.length)] || VIP_STREAMERS[0];
    this.state.visitedVips.push(pick.id);
    return pick;
  }

  spawnCustomer(isVip = false) {
    const vipData = isVip ? this.pickVipStreamer() : null;
    const persona = vipData
      ? {
          id: vipData.id,
          name: vipData.name,
          shirtColor: vipData.shirtColor,
          hairColor: vipData.hairColor,
          prefers: vipData.prefers,
          patience: vipData.patience,
          dwellSeconds: vipData.dwellSeconds,
          priceSensitivity: vipData.priceSensitivity,
          tipFactor: vipData.tipFactor
        }
      : this.pickPersona();
    const chan = BUSINESS_POLICIES.channelFocus.find((p) => p.id === (this.state.policies?.channelFocus || 'seimbang')) || BUSINESS_POLICIES.channelFocus[0];
    let takeOutChance = isVip ? 0 : Math.max(0.08, Math.min(0.92, this.weather.takeOutRatio + (chan.takeoutBonus || 0)));
    if (persona.id === 'ojol') takeOutChance = Math.min(0.92, takeOutChance + 0.35);
    if (this.state.campaigns?.endorse_ojol > 0) takeOutChance = Math.min(0.88, takeOutChance + 0.16);
    if (this.furnEff.hasOjolBooth) takeOutChance = Math.min(0.9, takeOutChance + 0.12);
    if (this.state.dayModifiers.promoEsKampus) takeOutChance = Math.min(0.85, takeOutChance + 0.15);

    const isTakeOut = Math.random() < takeOutChance;
    const menu = this.pickOrder(persona, isTakeOut);
    if (!menu) {
      this.state.dailyLedger.lostCount++;
      this.onLog(`Pelanggan batal: menu pagi terkunci akibat logistik telat!`, 'bad');
      return;
    }

    const price = this.state.menuPrices[menu.id] || menu.basePrice;
    const endlessPriceTight = this.state.mode === 'sandbox' ? 0.1 : 0;
    if (price > menu.basePrice * (1.42 - endlessPriceTight - (persona.priceSensitivity - 0.8) * 0.25)) {
      this.state.dailyLedger.lostCount++;
      this.addPopup(DOOR_POS.x, DOOR_POS.y - 25, '💸 Kemahalan!', '#ff8585');
      this.onLog(`${persona.name} batal beli ${menu.name} (${formatRp(price)} kemahalan).`, 'warn');
      return;
    }

    // Dynamic prep time driven by Employee Stats, Role Specializations & Placed Machines!
    let prep = (menu.prepSeconds * 0.82) / this.team.speedMult;
    if (menu.category === 'drink') {
      prep /= 1 + this.furnEff.drinkSpeedBonus + (this.team.drinkSpeedBonus || 0);
      if (this.state.dayModifiers.espressoBoost) prep *= 0.82;
      if (this.state.dayModifiers.espressoPenalty) prep *= 1.28;
    } else {
      prep /= 1 + this.furnEff.foodSpeedBonus + (this.team.foodSpeedBonus || 0);
    }
    if (isTakeOut && this.furnEff.hasOjolBooth) prep *= 0.8;
    if (isTakeOut && (this.team.takeOutSpeedBonus || 0) > 0) {
      prep /= 1 + this.team.takeOutSpeedBonus;
    }
    if (this.state.dayModifiers?.fastTurnoverBoost) prep *= 0.82;
    prep = Math.max(0.42, prep);

    // Patience boosted by Employee Service stat, Kasir specialization & Interior Comfort
    const servicePatienceMult =
      1 + (this.team.serviceBonus + (this.team.patienceBonusPct || 0) + this.furnEff.comfortBonus * 0.5) / 100;
    const endlessPatienceMult = this.state.mode === 'sandbox'
      ? Math.max(0.62, 0.88 - Math.floor((this.state.day - 1) / 7) * 0.04)
      : 1;
    const maxPatience = persona.patience * servicePatienceMult * endlessPatienceMult * (this.state.dayModifiers.jukirPenalty ? 0.85 : 1);

    // Allocate a strictly unique, non-overlapping single-file Queue Slot along y=276 (NEVER overlaps tables or another guest!)
    const queueSlot = this.allocateQueueSlot();
    if (queueSlot === -1) {
      this.state.dailyLedger.lostCount++;
      this.addPopup(DOOR_POS.x, DOOR_POS.y - 26, '🚶 Antrean Penuh!', '#f4a261');
      return;
    }
    const queueX = QUEUE_SLOTS_X[queueSlot];
    const queueY = CORRIDOR_Y;
    // Strictly inside the open doorway threshold (x: 468..492 -> NEVER clips open door leaves x=413..440 or 519..546!)
    const doorLaneX = DOOR_POS.x + ((this.nextId % 3) - 1) * 9;

    // Walk STRAIGHT NORTH through the open doorway (480, 526 -> 406) BEFORE turning on the interior tiled floor!
    const enterWaypoints = [
      { x: doorLaneX, y: FOYER_Y },
      ...this.findFloorPath(doorLaneX, FOYER_Y, queueX, queueY)
    ];

    if (isVip && vipData) {
      sfx.vip();
      if (vipData.bgmTrack) sfx.playTrack(vipData.bgmTrack);
      this.addPopup(DOOR_POS.x, FOYER_Y - 36, `${vipData.tag}!`, vipData.accent || '#ffd166');
      this.onLog(vipData.enterMsg, 'good');
    }

    const newCust = {
      id: this.nextId++,
      persona,
      isVip,
      vipData,
      liveViewers: vipData ? vipData.baseViewers : 0,
      isTakeOut,
      menu,
      orderIcon: menu.icon,
      x: doorLaneX,
      y: DOOR_POS.y,
      facing: -1,
      walkSpeed: 214 + (this.nextId % 5) * 8,
      queueSlot,
      targetQueueX: queueX,
      waypoints: enterWaypoints,
      state: 'entering',
      prepLeft: prep,
      maxPatience,
      patienceLeft: maxPatience,
      dwellLeft: (persona.dwellSeconds * this.weather.dwellMultiplier) / (1 + (this.team.tableTurnoverBonus || 0)),
      tableIdx: -1,
      emote: '',
      chatter: '',
      chatterTimer: 0
    };
    if (isVip) this.activeStreamer = newCust;
    this.customers.push(newCust);
  }

  setExitPath(c) {
    c.queueSlot = -1;
    // Walk via A* inside shop to open doorway center (471..489, 406), then STRAIGHT SOUTH out through open doors!
    const doorLaneX = DOOR_POS.x + ((c.id % 3) - 1) * 9;
    c.waypoints = [
      ...this.findFloorPath(c.x, c.y, doorLaneX, FOYER_Y),
      { x: doorLaneX, y: FOYER_Y },
      { x: doorLaneX, y: DOOR_POS.y + 18 }
    ];
    c.state = 'leaving';
    this.advanceQueueLine();
  }

  updateCustomers(dt) {
    const maxTables = getTableCapacity(this.state);

    for (const c of this.customers) {
      if (c.state === 'gone') continue;

      if (c.state === 'entering' || c.state === 'walking_table' || c.state === 'leaving') {
        const wp = c.waypoints && c.waypoints.length ? c.waypoints[0] : null;
        if (!wp) {
          if (c.state === 'entering') c.state = c.isTakeOut ? 'waiting_takeout' : 'queue';
          else if (c.state === 'walking_table') c.state = 'seated';
          else if (c.state === 'leaving') c.state = 'gone';
          continue;
        }
        const dx = wp.x - c.x;
        const dy = wp.y - c.y;
        const dist = Math.hypot(dx, dy);
        const speed = c.walkSpeed || 225;
        if (Math.abs(dx) > 1.5) c.facing = dx >= 0 ? 1 : -1;
        if (dist <= speed * dt + 2) {
          c.x = wp.x;
          c.y = wp.y;
          c.waypoints.shift();
          if (c.waypoints.length === 0) {
            if (c.state === 'entering') {
              c.state = c.isTakeOut ? 'waiting_takeout' : 'queue';
            } else if (c.state === 'walking_table') {
              c.state = 'seated';
            } else if (c.state === 'leaving') {
              c.state = 'gone';
            }
          }
        } else {
          c.x += (dx / dist) * speed * dt;
          c.y += (dy / dist) * speed * dt;
        }
      } else if (c.state === 'queue' || c.state === 'waiting_takeout') {
        // Smoothly glide forward when a front queue slot opens!
        if (typeof c.targetQueueX === 'number' && Math.abs(c.x - c.targetQueueX) > 1.5) {
          const dir = c.targetQueueX > c.x ? 1 : -1;
          c.facing = dir;
          c.x += dir * Math.min(Math.abs(c.targetQueueX - c.x), 150 * dt);
        }
        c.patienceLeft -= dt;
        if (c.patienceLeft <= 0) {
          const reason = !c.isTakeOut && maxTables === 0 ? '🪑 Tidak ada meja!' : '😠 Kelamaan!';
          this.failCustomer(c, reason, 'angry');
          continue;
        }

        if (!c.isTakeOut) {
          const freeTable = this.findFreeTable(maxTables);
          if (freeTable === -1) continue;
        }

        const brewMult = this.baristaBoostLeft > 0 ? OPS_BOOST_BALANCE.prepSpeedMultiplier : 1;
        c.prepLeft -= dt * brewMult;
        if (c.prepLeft <= 0) {
          this.serveCustomer(c, maxTables);
        }
      } else if (c.state === 'seated') {
        c.dwellLeft -= dt;
        // Coffee Talk–style cozy seated customer chatter + Iconic Gaming YouTuber Live Stream Catchphrases!
        if (c.isVip && c.liveViewers) {
          c.liveViewers += Math.round(dt * 420);
        }
        if (!c.chatter && Math.random() < dt * (c.isVip ? 0.55 : 0.28)) {
          const linesByPersona = {
            engkong: ['Kopi saring Pak Hok tiada dua!', 'Aromanya masih persis tahun 98...', 'Enak banget ngopi pagi di sini!'],
            mahasiswa: ['WiFi lancar, skripsi aman!', 'Es kopi susunya nagih banget!', 'Harganya ramah kantong mahasiswa!'],
            pekerja: ['Roti srikaya lumer, semangat kerja!', 'Lebih nikmat dari kafe mahal seberang!', 'Pas banget buat sarapan cepat!'],
            ojol: ['Alhamdulillah parkir gratis & adem!', 'Layanannya sat-set banget!', 'Rekomen banget buat driver!'],
            vip_critic: ['📸 Rasanya otentik 10/10! Auto viral!', '🌟 Konten review terbaik minggu ini!']
          };
          const pool = c.vipData?.chatter || linesByPersona[c.persona.id] || linesByPersona.mahasiswa;
          c.chatter = pool[Math.floor(Math.random() * pool.length)];
          c.chatterTimer = c.isVip ? 3.4 : 2.6;
        }
        if (c.chatterTimer > 0) {
          c.chatterTimer -= dt;
          if (c.chatterTimer <= 0) c.chatter = '';
        }
        if (c.dwellLeft <= 0) {
          if (c.tableIdx >= 0) {
            this.tables[c.tableIdx] = null;
            const acBonus = this.furnEff.hasAC && this.dayCfg.weather === 'hot' ? 1 + this.furnEff.hotTipBonus : 1;
            const tip = Math.round((1500 + Math.random() * 2500) * acBonus);
            if (Math.random() < 0.55) {
              this.tableCoins[c.tableIdx] = (this.tableCoins[c.tableIdx] || 0) + tip;
            }
          }
          this.setExitPath(c);
        }
      }
    }

    if (this.customers.length > 65) {
      this.customers = this.customers.filter((c) => c.state !== 'gone');
    }
  }

  findFreeTable(maxTables) {
    for (let i = 0; i < Math.min(maxTables, this.tables.length); i++) {
      if (!this.tables[i]) return i;
    }
    return -1;
  }

  serveCustomer(c, maxTables) {
    const ledger = this.state.dailyLedger;
    if (!this.hasStockForMenu(c.menu, c.isTakeOut)) {
      ledger.menuStats[c.menu.id].lostStock++;
      this.failCustomer(c, '🫗 Stok Habis!', 'stock');
      return;
    }

    let freeTable = -1;
    if (!c.isTakeOut) {
      freeTable = this.findFreeTable(maxTables);
      if (freeTable === -1) return;
    }

    this.consumeStockForMenu(c.menu, c.isTakeOut);
    const hh = BUSINESS_POLICIES.happyHour.find((p) => p.id === (this.state.policies?.happyHour || 'normal')) || BUSINESS_POLICIES.happyHour[0];
    const isAfternoonHappyHour = this.gameMinutes >= 15 * 60 && hh.afternoonPriceMult < 1;
    const rawPrice = this.state.menuPrices[c.menu.id] || c.menu.basePrice;
    const price = isAfternoonHappyHour ? Math.round((rawPrice * hh.afternoonPriceMult) / 500) * 500 : rawPrice;
    const hpp = calculateMenuHPP(this.state, c.menu.id, c.isTakeOut);

    let tip = 0;
    if (c.patienceLeft / c.maxPatience > 0.42) {
      const sTier = SUPPLIER_TIERS.find((t) => t.id === (this.state.supplierTier || 'standar')) || SUPPLIER_TIERS[1];
      const sop = BUSINESS_POLICIES.portionSop.find((p) => p.id === (this.state.policies?.portionSop || 'standar')) || BUSINESS_POLICIES.portionSop[1];
      const chan = BUSINESS_POLICIES.channelFocus.find((p) => p.id === (this.state.policies?.channelFocus || 'seimbang')) || BUSINESS_POLICIES.channelFocus[0];
      let tipMult =
        c.persona.tipFactor +
        Math.max(0, this.team.qualityBonus) * 0.005 +
        (this.team.tipBonusRate || 0) +
        (c.persona.id === 'engkong' ? this.bondFx?.engkongTipBonus || 0 : this.bondFx?.generalTipBonus || 0) +
        (sTier.tipMod || 0) +
        (sop.tipMod || 0) +
        (!c.isTakeOut ? (chan.dineBonus || 0) : 0);
      if (!c.isTakeOut && this.furnEff.hasAC && this.dayCfg.weather === 'hot') {
        tipMult += this.furnEff.hotTipBonus;
      }
      if (this.state.dayModifiers.bpomBonus) tipMult += 0.15;
      if (tipMult > 0 && Math.random() < 0.38) {
        tip = Math.round((price * tipMult) / 500) * 500;
      }
    }

    // Serving Combo Streak & VIP Food Vlogger Viral Review!
    this.comboStreak += 1;
    if (this.comboStreak > this.maxCombo) this.maxCombo = this.comboStreak;

    if (this.comboStreak >= 3) {
      const comboBonus = Math.min(3500, this.comboStreak * 400);
      tip += comboBonus;
      sfx.combo(this.comboStreak);
    } else {
      sfx.coin(Math.max(0, this.comboStreak - 1));
    }

    if (this.comboStreak === 5) {
      this.triggerAnimeCutIn('awen', 'COMBO x5!!', '🔥 SHOKUGEKI KOPI FEVER!', '#ffd166', '#14532d', '#064e3b');
    } else if (this.comboStreak === 10) {
      this.triggerAnimeCutIn('kaksiti', 'GOD BARISTA!!', '⚡ COMBO x10 TANPA CELAH!', '#ffe066', '#991b1b', '#4c0519');
    }

    if (c.isVip) {
      const vd = c.vipData;
      const vipBonus = vd?.cashBonus || 120000;
      const pBonus = vd?.percayaBonus || 1;
      const dBonus = vd?.dataBonus || 0;
      recordCashTransaction(this.state, 'vip_bonus', vipBonus, `Bonus VIP Live: ${vd?.shortName || 'VIP'}`);
      this.state.percaya += pBonus;
      if (dBonus) this.state.data += dBonus;
      this.viralBoostMinutes = Math.max(this.viralBoostMinutes, vd?.viralMinutes || 120);
      this.viralStreamerLabel = vd ? `${vd.shortName} RAID!` : 'KEDAI VIRAL!';
      if (c.liveViewers) c.liveViewers += 12500;
      this.spawnConfetti(c.x, c.y - 30, 38);
      this.triggerAnimeCutIn(
        vd?.id || 'awen',
        vd?.cutInTitle || 'REVIEW VIRAL!!',
        vd?.cutInSub || `🌟 +${formatRp(vipBonus)} & +${pBonus} PERCAYA!`,
        vd?.accent || '#ffe066',
        vd?.bgStart || '#b45309',
        vd?.bgEnd || '#451a03'
      );
      sfx.win();
      const extraTag = dBonus ? ` & +${dBonus} DATA` : '';
      this.addPopup(c.x, c.y - 62, `🔴 ${vd?.shortName || 'VIP'} LIVE! +${formatRp(vipBonus)} & +${pBonus} PERCAYA${extraTag}!`, vd?.accent || '#ffd166');
      this.onLog(vd?.winLog || '🌟 Vlogger Kuliner VIP mengunggah review 5 bintang! Bonus +Rp120.000, Percaya +1, & Kedai jadi Viral!', 'good');
      this.onAchievementEvent('viral_vip');
    }

    recordCashTransaction(this.state, 'revenue', price, `Penjualan: ${c.menu.name}`);
    if (tip > 0) {
      recordCashTransaction(this.state, 'tips', tip, `Tips & Combo: ${c.menu.name}`);
    }
    ledger.cogs += hpp;
    ledger.servedCount++;
    if (c.isTakeOut) ledger.takeOutCount++;
    else ledger.dineInCount++;

    const ms = ledger.menuStats[c.menu.id];
    ms.sold++;
    if (c.isTakeOut) ms.takeOutSold++;
    else ms.dineInSold++;
    ms.revenue += price;
    ms.cogs += hpp;

    this.onAchievementEvent('served', { served: ledger.servedCount, combo: this.comboStreak });

    if (ledger.servedCount === 1) {
      this.onLog(`☕ Pesanan pertama tersaji: ${c.menu.name} untuk ${c.persona.name} (+${formatRp(price)}).`, 'good');
    } else if (ledger.servedCount % 5 === 0) {
      this.onLog(`🔥 ${ledger.servedCount} porsi tersaji! Omzet berjalan ${formatRp(ledger.revenue + ledger.tips)} (Combo x${this.comboStreak}).`, 'good');
    }

    const comboTag = this.comboStreak >= 3 ? ` 🔥x${this.comboStreak}` : '';
    this.addPopup(c.x, c.y - 36, `+${formatRp(price)}${tip ? ' (+tip)' : ''}${comboTag}`, '#7be3b3');

    if (c.isTakeOut) {
      c.emote = '😋';
      this.setExitPath(c);
    } else {
      c.queueSlot = -1;
      c.tableIdx = freeTable;
      this.tables[freeTable] = c.id;
      const slot = this.furnEff.tableSlots[freeTable];
      const chairPos = slot ? getChairCanvasPos(slot) : { x: 320, y: 340 };
      c.state = 'walking_table';
      c.waypoints = this.findFloorPath(c.x, c.y, chairPos.x, chairPos.y);
      this.advanceQueueLine();
    }

    this.assignStaffDelivery(c, freeTable);

    computeSatisfactionIndex(ledger, this.state);
    this.onUpdateHud();
  }

  failCustomer(c, popupText, reason) {
    const ledger = this.state.dailyLedger;
    this.comboStreak = 0;
    if (reason === 'angry') ledger.angryCount++;
    else ledger.lostCount++;
    c.emote = reason === 'stock' ? '🫗' : '💢';
    this.setExitPath(c);
    if (c.isVip && c.vipData) {
      // Embarrassing Live Clip penalty when failing a YouTuber who is LIVE on stream!
      this.state.percaya = (this.state.percaya || 0) - 1;
      this.addPopup(c.x, c.y - 54, `😱 KENA KLIP LIVE ${c.vipData.shortName}! -1 PERCAYA`, '#ff5c7c');
      this.onLog(c.vipData.failLog, 'bad');
    } else {
      this.addPopup(c.x, c.y - 36, popupText, '#ff8585');
      this.onLog(
        `${c.persona.name} pergi kecewa (${reason === 'stock' ? `bahan ${c.menu.name} habis` : 'meja penuh / antre lama'}).`,
        'bad'
      );
    }
    computeSatisfactionIndex(ledger, this.state);
    this.onUpdateHud();
  }

  triggerAnimeCutIn(speaker, title, subtitle, accent, bgStart, bgEnd) {
    sfx.animeCutIn();
    this.activeCutIn = {
      elapsed: 0,
      duration: 0.92,
      speaker,
      title,
      subtitle,
      accent,
      bgStart,
      bgEnd
    };
  }

  spawnConfetti(x, y, count = 20) {
    const colors = ['#ffd166', '#45d19e', '#38bdf8', '#ff8fa3', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 170;
      this.confetti.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 90,
        col: colors[i % colors.length],
        life: 0.9 + Math.random() * 0.5
      });
    }
  }

  updateConfetti(dt) {
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const p = this.confetti[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
      if (p.life <= 0) this.confetti.splice(i, 1);
    }
  }

  getBaristaBoostStatus() {
    const cfg = OPS_BOOST_BALANCE;
    const speedBonusPct = Math.round((cfg.prepSpeedMultiplier - 1) * 100);
    if (this.baristaBoostLeft > 0) {
      return {
        state: 'active',
        ratio: Math.max(0, Math.min(1, this.baristaBoostLeft / cfg.activeDurationSec)),
        activeLeft: this.baristaBoostLeft,
        cooldownLeft: this.baristaBoostCooldown,
        speedBonusPct
      };
    }
    if (this.baristaBoostCooldown > 0) {
      return {
        state: 'cooldown',
        ratio: Math.max(0, Math.min(1, 1 - this.baristaBoostCooldown / cfg.cooldownSec)),
        activeLeft: 0,
        cooldownLeft: this.baristaBoostCooldown,
        speedBonusPct
      };
    }
    return {
      state: 'ready',
      ratio: 1,
      activeLeft: 0,
      cooldownLeft: 0,
      speedBonusPct
    };
  }

  activateBaristaBoost(targetCustomer = null) {
    if (this.paused || this.finished) return { ok: false, reason: 'inactive' };
    if (this.baristaBoostLeft > 0) {
      return { ok: false, reason: 'active', activeLeft: this.baristaBoostLeft };
    }
    if (this.baristaBoostCooldown > 0) {
      return { ok: false, reason: 'cooldown', cooldownLeft: this.baristaBoostCooldown };
    }

    const cfg = OPS_BOOST_BALANCE;
    this.baristaBoostLeft = cfg.activeDurationSec;
    this.baristaBoostCooldown = cfg.cooldownSec;

    const focus =
      targetCustomer ||
      this.customers.find((c) => c.state === 'queue' || c.state === 'waiting_takeout') ||
      null;
    this.focusedCustomerId = focus ? focus.id : null;

    if (focus) {
      // Partial boost only — never instant-serves 0s so machines & hired staff stay essential
      focus.prepLeft = Math.max(
        cfg.minPrepLeftAfterTrimSec,
        focus.prepLeft * (1 - cfg.targetInstantTrimRatio)
      );
      focus.patienceLeft = Math.min(
        focus.maxPatience,
        focus.patienceLeft + focus.maxPatience * cfg.targetPatienceGainRatio
      );
    }

    sfx.stamp();
    const speedBonusPct = Math.round((cfg.prepSpeedMultiplier - 1) * 100);
    const px = focus ? focus.x : UNIFIED_COUNTER_POS.x;
    const py = focus ? focus.y - 54 : UNIFIED_COUNTER_POS.y - 44;
    this.addPopup(px, py, `🔥 Fokus Seduh +${speedBonusPct}%!`, '#ffe066');
    return { ok: true, focusedId: this.focusedCustomerId, speedBonusPct };
  }

  handleCanvasClick(mx, my) {
    if (this.paused || this.finished) return;

    // 0. Pet Mochi the Kopitiam Cat! (Stardew Valley charm + Real Patience Buff!)
    if (Math.hypot(mx - CAT_POS.x, my - CAT_POS.y) < 34) {
      sfx.purr();
      this.mochiHearts = 1.6;
      this.onAchievementEvent('pet_mochi');
      if (this.mochiCooldown <= 0) {
        this.mochiCooldown = 6;
        for (const c of this.customers) {
          if (c.state === 'queue' || c.state === 'waiting_takeout') {
            c.patienceLeft = Math.min(c.maxPatience, c.patienceLeft + c.maxPatience * 0.18);
          }
        }
        this.addPopup(CAT_POS.x, CAT_POS.y - 26, '♥ Meow! Pelanggan makin sabar!', '#ff8fa3');
      } else {
        this.addPopup(CAT_POS.x, CAT_POS.y - 24, '♥ Purrr~ Mochi senang!', '#ff8fa3');
      }
      return;
    }

    for (let i = 0; i < this.furnEff.tableSlots.length; i++) {
      if ((this.tableCoins[i] || 0) > 0) {
        const pos = getTableSlotCanvasPos(this.furnEff.tableSlots[i]);
        if (Math.hypot(mx - pos.x, my - (pos.y - 10)) < 40) {
          const tip = this.tableCoins[i];
          this.tableCoins[i] = 0;
          recordCashTransaction(this.state, 'tips', tip, 'Tips Koin Meja');
          sfx.coin();
          this.addPopup(pos.x, pos.y - 30, `💰 Tips +${formatRp(tip)}`, '#ffd166');
          this.onUpdateHud();
          return;
        }
      }
    }

    for (const c of this.customers) {
      if ((c.state === 'queue' || c.state === 'waiting_takeout') && Math.hypot(mx - c.x, my - (c.y - 26)) < 46) {
        const res = this.activateBaristaBoost(c);
        if (!res.ok) {
          if (res.reason === 'active') {
            this.addPopup(c.x, c.y - 52, '🔥 Fokus Seduh Aktif!', '#ffe066');
          } else if (res.reason === 'cooldown') {
            sfx.click();
            this.addPopup(c.x, c.y - 52, `⏳ Isi Ulang (${Math.ceil(res.cooldownLeft)}s)`, '#9eb3a8');
          }
        }
        return;
      }
    }
  }

  initStaffActors() {
    const localEmps = (this.state.employees || []).filter((e) => !e.assignedBranch && !e.restingToday);
    return localEmps.map((emp, idx) => {
      const sp = getStaffSpot(idx);
      return {
        id: emp.id,
        emp,
        idx,
        zone: sp.zone,
        homeX: sp.x,
        homeY: sp.y,
        tagOffsetY: sp.tagY - sp.y,
        x: sp.x,
        y: sp.y,
        state: 'idle',
        stateTimer: 0,
        walkPhase: 0,
        facing: 1,
        carryingCup: false,
        orderIcon: '',
        waypoints: [],
        targetCustomerId: null
      };
    });
  }

  advanceActorWaypoints(actor, dt, moveSpeed) {
    if (!actor.waypoints || actor.waypoints.length === 0) return true;
    const wp = actor.waypoints[0];
    const dx = wp.x - actor.x;
    const dy = wp.y - actor.y;
    const dist = Math.hypot(dx, dy);
    if (Math.abs(dx) > 1.2) actor.facing = dx >= 0 ? 1 : -1;
    actor.walkPhase += dt * Math.max(4, moveSpeed / 22);
    if (dist <= moveSpeed * dt + 2) {
      actor.x = wp.x;
      actor.y = wp.y;
      actor.waypoints.shift();
      return actor.waypoints.length === 0;
    }
    actor.x += (dx / dist) * moveSpeed * dt;
    actor.y += (dy / dist) * moveSpeed * dt;
    return false;
  }

  assignStaffDelivery(customer, freeTable) {
    const icon = customer?.menu?.icon || '☕';
    this.awenState = 'serving';
    this.awenServeTimer = 0.9;
    this.awenOrderIcon = icon;

    // Counter staff briefly animate order handoff
    for (const actor of this.staffActors || []) {
      if (actor.zone === 'left' || actor.zone === 'right') {
        actor.state = 'serving';
        actor.stateTimer = 0.95;
        actor.carryingCup = true;
        actor.orderIcon = icon;
      }
    }

    // Floor staff carry tray to the customer's table (or take-out handoff) via collision-free path!
    const floorActors = (this.staffActors || []).filter((a) => a.zone === 'floor');
    if (floorActors.length === 0) return;

    const chosen =
      floorActors.find((a) => a.state === 'brewing' && a.targetCustomerId === customer.id) ||
      floorActors.find((a) => a.state === 'brewing') ||
      floorActors.find((a) => a.state === 'idle') ||
      floorActors.find((a) => a.state === 'returning');
    if (!chosen) return;

    let targetX = Math.max(UNIFIED_COUNTER_POS.x + 16, Math.min(620, customer.x));
    let targetY = CORRIDOR_Y;
    if (!customer.isTakeOut && freeTable >= 0 && this.furnEff.tableSlots[freeTable]) {
      const slotPos = getTableSlotCanvasPos(this.furnEff.tableSlots[freeTable]);
      targetX = slotPos.x;
      targetY = Math.max(CORRIDOR_Y, Math.min(FOYER_Y - 6, slotPos.y - 8));
    }

    chosen.state = 'delivering';
    chosen.carryingCup = true;
    chosen.orderIcon = icon;
    chosen.targetCustomerId = customer.id;
    chosen.stateTimer = 0;
    chosen.waypoints = this.findFloorPath(chosen.x, chosen.y, targetX, targetY);
  }

  updateStaffActors(dt) {
    const waiting = this.customers.filter((c) => c.state === 'queue' || c.state === 'waiting_takeout');
    const boostActive = this.baristaBoostLeft > 0;
    const boostMult = boostActive ? 1.35 : 1.0;

    // Awen counter state machine
    if (this.awenServeTimer > 0) {
      this.awenServeTimer = Math.max(0, this.awenServeTimer - dt);
      this.awenState = 'serving';
    } else if (waiting.length > 0 || boostActive) {
      this.awenState = 'brewing';
      this.awenOrderIcon = waiting[0]?.menu?.icon || '☕';
    } else {
      this.awenState = 'idle';
      this.awenOrderIcon = '';
    }

    const actors = this.staffActors || [];
    let brewingFloorCount = actors.filter((a) => a.zone === 'floor' && a.state === 'brewing').length;

    for (const actor of actors) {
      if (actor.zone === 'left' || actor.zone === 'right') {
        if (actor.state === 'serving') {
          actor.stateTimer -= dt;
          const handoffX = actor.homeX + (actor.zone === 'left' ? 12 : -12);
          actor.x += (handoffX - actor.x) * Math.min(1, dt * 8);
          actor.walkPhase += dt * 6.5 * boostMult;
          if (actor.stateTimer <= 0) {
            actor.state = waiting.length > 0 || boostActive ? 'brewing' : 'idle';
          }
        } else if (waiting.length > 0 || boostActive) {
          actor.state = 'brewing';
          actor.carryingCup = actor.zone === 'left';
          actor.orderIcon = waiting[0]?.menu?.icon || '☕';
          const targetX = actor.homeX + Math.sin(this.simTime * 2.2 * boostMult + actor.idx) * 10;
          actor.x += (targetX - actor.x) * Math.min(1, dt * 7);
          actor.walkPhase += dt * 5.2 * boostMult;
        } else {
          actor.state = 'idle';
          actor.carryingCup = false;
          actor.orderIcon = '';
          actor.x += (actor.homeX - actor.x) * Math.min(1, dt * 6);
          actor.walkPhase = 0;
        }
        continue;
      }

      // Floor staff state machine: idle <-> brewing (at counter) -> delivering (to table) -> serving -> returning -> idle
      const statScale = Math.max(0.85, Math.min(1.25, (actor.emp?.stats?.speed || 75) / 75));
      const moveSpeed = 148 * boostMult * statScale;

      if (actor.state === 'delivering') {
        const arrived = this.advanceActorWaypoints(actor, dt, moveSpeed);
        if (arrived) {
          actor.state = 'serving';
          actor.stateTimer = 0.65;
          actor.walkPhase = 0;
        }
      } else if (actor.state === 'serving') {
        actor.stateTimer -= dt;
        if (actor.stateTimer <= 0) {
          actor.carryingCup = false;
          actor.orderIcon = '';
          actor.targetCustomerId = null;
          actor.state = 'returning';
          actor.waypoints = [
            ...this.findFloorPath(actor.x, actor.y, actor.homeX, CORRIDOR_Y),
            { x: actor.homeX, y: actor.homeY }
          ];
        }
      } else if (actor.state === 'returning') {
        const arrived = this.advanceActorWaypoints(actor, dt, moveSpeed);
        if (arrived) {
          actor.x = actor.homeX;
          actor.y = actor.homeY;
          actor.state = 'idle';
          actor.walkPhase = 0;
        }
      } else if (actor.state === 'brewing') {
        if (waiting.length === 0 && !boostActive) {
          actor.carryingCup = false;
          actor.orderIcon = '';
          actor.targetCustomerId = null;
          actor.state = 'returning';
          actor.waypoints = [
            ...this.findFloorPath(actor.x, actor.y, actor.homeX, CORRIDOR_Y),
            { x: actor.homeX, y: actor.homeY }
          ];
          continue;
        }
        const atCounter = this.advanceActorWaypoints(actor, dt, moveSpeed);
        if (atCounter) {
          actor.carryingCup = true;
          actor.orderIcon = waiting[0]?.menu?.icon || '☕';
          actor.walkPhase += dt * 4.2 * boostMult;
        }
      } else {
        // idle at home station
        actor.x = actor.homeX;
        actor.y = actor.homeY;
        actor.carryingCup = false;
        actor.orderIcon = '';
        actor.walkPhase = 0;
        if (waiting.length > 0 && brewingFloorCount < Math.min(2, waiting.length)) {
          const cust = waiting[brewingFloorCount % waiting.length];
          const pickupX = UNIFIED_COUNTER_POS.x + 34 + (actor.idx % 3) * 18;
          actor.state = 'brewing';
          actor.targetCustomerId = cust.id;
          actor.orderIcon = cust.menu?.icon || '☕';
          actor.waypoints = this.findFloorPath(actor.x, actor.y, pickupX, CORRIDOR_Y);
          brewingFloorCount++;
        }
      }
    }
  }

  collectAllRemainingCoins() {
    for (let i = 0; i < this.tableCoins.length; i++) {
      if (this.tableCoins[i] > 0) {
        const coin = this.tableCoins[i];
        this.tableCoins[i] = 0;
        recordCashTransaction(this.state, 'tips', coin, 'Tips Koin Meja (Tutup Kedai)');
      }
    }
  }

  updatePopups(dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y -= 28 * dt;
      p.life -= dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
  }
}
