// KOHPITIAM — Reusable Spotlight Guided Tutorial Engine (SVG Mask Cutout + Pixel SVG Cursor)

import { sfx } from '../engine/audio.js';
import { isTutorialAutoDisabled, setTutorialAutoDisabled } from '../engine/state.js';

let activeController = null;

export function projectCanvasSubRect(canvasDomRect, subRect) {
  if (!canvasDomRect || !subRect) return canvasDomRect;
  const logW = Math.max(1, Number(subRect.logicalW) || 960);
  const logH = Math.max(1, Number(subRect.logicalH) || 580);
  const scaleX = (canvasDomRect.width || logW) / logW;
  const scaleY = (canvasDomRect.height || logH) / logH;
  const left = (canvasDomRect.left || 0) + (Number(subRect.x) || 0) * scaleX;
  const top = (canvasDomRect.top || 0) + (Number(subRect.y) || 0) * scaleY;
  const width = Math.max(36, (Number(subRect.w) || 160) * scaleX);
  const height = Math.max(32, (Number(subRect.h) || 120) * scaleY);
  return { left, top, width, height, right: left + width, bottom: top + height };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function rectsOverlapArea(a, b) {
  const xOverlap = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const yOverlap = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return xOverlap * yOverlap;
}

/**
 * Pure geometry solver for spotlight cutout, explanation card, and animated SVG cursor.
 * Guarantees zero off-screen clipping on 1024px-1440px and avoids overlapping the highlighted target.
 */
export function computeSpotlightLayout(
  targetRect,
  viewport = { width: 1280, height: 720 },
  cardSize = { width: 324, height: 176 },
  opts = {}
) {
  const vw = Math.max(320, Number(viewport.width) || 1280);
  const vh = Math.max(320, Number(viewport.height) || 720);
  const pad = Number.isFinite(opts.padding) ? opts.padding : 8;
  const margin = 14;
  const gap = 18;
  const cursorSize = 34;

  const rawX = (targetRect?.left ?? vw * 0.35) - pad;
  const rawY = (targetRect?.top ?? vh * 0.25) - pad;
  const rawW = Math.max(36, (targetRect?.width ?? 220) + pad * 2);
  const rawH = Math.max(32, (targetRect?.height ?? 140) + pad * 2);

  const hx = clamp(rawX, 6, Math.max(6, vw - 42));
  const hy = clamp(rawY, 6, Math.max(6, vh - 38));
  let hw = Math.min(rawW, vw - hx - 6);
  let hh = Math.min(rawH, vh - hy - 6);
  let finalHx = hx;
  let finalHy = hy;
  let rx = 14;
  if (opts.shape === 'circle') {
    const side = Math.min(Math.max(hw, hh), Math.min(vw - 12, vh - 12));
    const cx = hx + hw / 2;
    const cy = hy + hh / 2;
    finalHx = clamp(cx - side / 2, 6, Math.max(6, vw - side - 6));
    finalHy = clamp(cy - side / 2, 6, Math.max(6, vh - side - 6));
    hw = side;
    hh = side;
    rx = Math.round(side / 2);
  }

  const hole = { x: Math.round(finalHx), y: Math.round(finalHy), w: Math.round(hw), h: Math.round(hh), rx };
  const cw = Math.min(Number(cardSize.width) || 324, vw - margin * 2);
  const ch = Math.min(Number(cardSize.height) || 176, vh - margin * 2);

  const holeCenterX = hole.x + hole.w / 2;
  const holeCenterY = hole.y + hole.h / 2;

  const sideOrder = [];
  if (opts.preferredSide) sideOrder.push(opts.preferredSide);
  for (const s of ['bottom', 'top', 'right', 'left']) {
    if (!sideOrder.includes(s)) sideOrder.push(s);
  }

  const candidates = sideOrder.map((side) => {
    let x = margin;
    let y = margin;
    if (side === 'bottom') {
      x = clamp(holeCenterX - cw / 2, margin, vw - cw - margin);
      y = hole.y + hole.h + gap;
    } else if (side === 'top') {
      x = clamp(holeCenterX - cw / 2, margin, vw - cw - margin);
      y = hole.y - ch - gap;
    } else if (side === 'right') {
      x = hole.x + hole.w + gap;
      y = clamp(holeCenterY - ch / 2, margin, vh - ch - margin);
    } else {
      x = hole.x - cw - gap;
      y = clamp(holeCenterY - ch / 2, margin, vh - ch - margin);
    }
    const clampedX = clamp(x, margin, Math.max(margin, vw - cw - margin));
    const clampedY = clamp(y, margin, Math.max(margin, vh - ch - margin));
    const fitsRaw = x >= margin && y >= margin && x + cw <= vw - margin && y + ch <= vh - margin;
    const overlap = rectsOverlapArea({ x: clampedX, y: clampedY, w: cw, h: ch }, hole);
    return { side, x: Math.round(clampedX), y: Math.round(clampedY), fitsRaw, overlap };
  });

  // Prefer first candidate that fits cleanly with zero overlap; otherwise minimum overlap
  let chosen = candidates.find((c) => c.fitsRaw && c.overlap === 0);
  if (!chosen) {
    chosen = [...candidates].sort((a, b) => a.overlap - b.overlap)[0];
  }

  // Place animated pointer cursor at the edge of the spotlight hole, never covering main content or card
  const cardRect = { x: chosen.x, y: chosen.y, w: cw, h: ch };
  const cursorOptions = [
    // Cursor positioned outside edge, pointing INWARD toward the target
    {
      edge: 'top',
      dir: 'down',
      x: clamp(holeCenterX - cursorSize / 2, margin, vw - cursorSize - margin),
      y: hole.y - cursorSize - 6
    },
    {
      edge: 'bottom',
      dir: 'up',
      x: clamp(holeCenterX - cursorSize / 2, margin, vw - cursorSize - margin),
      y: hole.y + hole.h + 6
    },
    {
      edge: 'left',
      dir: 'right',
      x: hole.x - cursorSize - 6,
      y: clamp(holeCenterY - cursorSize / 2, margin, vh - cursorSize - margin)
    },
    {
      edge: 'right',
      dir: 'left',
      x: hole.x + hole.w + 6,
      y: clamp(holeCenterY - cursorSize / 2, margin, vh - cursorSize - margin)
    }
  ];

  // Prefer cursor on a side opposite/clear of the card, inside viewport, with zero card overlap
  const scoredCursors = cursorOptions.map((c) => {
    const inBounds = c.x >= 4 && c.y >= 4 && c.x + cursorSize <= vw - 4 && c.y + cursorSize <= vh - 4;
    const cardOverlap = rectsOverlapArea({ x: c.x, y: c.y, w: cursorSize, h: cursorSize }, cardRect);
    const sameAsCard = c.edge === chosen.side ? 1 : 0;
    const score = (inBounds ? 0 : 10000) + cardOverlap * 10 + sameAsCard * 120;
    return { ...c, score };
  });
  scoredCursors.sort((a, b) => a.score - b.score);
  const bestCursor = scoredCursors[0];

  return {
    hole,
    card: {
      x: chosen.x,
      y: chosen.y,
      w: Math.round(cw),
      side: chosen.side
    },
    cursor: {
      x: Math.round(clamp(bestCursor.x, 4, vw - cursorSize - 4)),
      y: Math.round(clamp(bestCursor.y, 4, vh - cursorSize - 4)),
      dir: bestCursor.dir,
      edge: bestCursor.edge
    }
  };
}

function buildPixelCursorSvg(dir = 'down') {
  // Custom retro pixel-art pointer arrow SVG (pointing DOWN by default, rotated by direction)
  const rotMap = { down: 0, left: 90, up: 180, right: 270 };
  const deg = rotMap[dir] ?? 0;
  return `
    <svg class="tut-cursor-svg" width="34" height="34" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${deg}deg);">
      <g shape-rendering="crispEdges">
        <path d="M9 2h6v8h4v2h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-2h4V2z" fill="#2A1A14"/>
        <path d="M10 3h4v8h3v1h-2v2h-2v2h-2v-2H9v-2H7v-1h3V3z" fill="#FFD166"/>
        <rect x="10" y="4" width="2" height="6" fill="#FFF7D6"/>
        <rect x="11" y="14" width="2" height="2" fill="#F4A261"/>
      </g>
    </svg>
  `;
}

function findScrollableAncestor(el) {
  if (!el || typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') return null;
  let cur = el.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const st = window.getComputedStyle(cur);
    const oy = st?.overflowY || '';
    if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight + 4) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function isRectNeedsScroll(rect, scrollParent, vh) {
  if (!rect || (rect.width === 0 && rect.height === 0)) return false;
  const pad = 48;
  if (rect.top < pad || rect.bottom > vh - pad) return true;
  if (scrollParent && typeof scrollParent.getBoundingClientRect === 'function') {
    const pRect = scrollParent.getBoundingClientRect();
    if (rect.top < pRect.top + 28 || rect.bottom > pRect.bottom - 28) return true;
  }
  return false;
}

export function canAutoLaunchSpotlight({ allowInsideModalId = null, state = null } = {}) {
  if (isTutorialAutoDisabled(state)) {
    return false;
  }
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') {
    return true;
  }
  const modalIds = ['modal-minigame', 'modal-dashboard', 'modal-journal', 'modal-gallery', 'modal-scoreboard'];
  for (const id of modalIds) {
    if (id === allowInsideModalId) continue;
    const m = document.getElementById(id);
    if (m && m.classList && !m.classList.contains('hidden')) {
      return false;
    }
  }
  const storyScreen = document.getElementById('screen-story');
  if (storyScreen && storyScreen.classList && storyScreen.classList.contains('active')) {
    return false;
  }
  return true;
}

export function isSpotlightActive() {
  return Boolean(activeController && activeController.isActive());
}

export function getActiveSpotlightController() {
  return activeController;
}

export function closeActiveSpotlight(reason = 'dismiss') {
  if (activeController) {
    const ctrl = activeController;
    activeController = null;
    ctrl.close(reason);
  }
}

export function startSpotlightTutorial({
  tourKey = '',
  state = null,
  steps = [],
  scope = null,
  mountRoot = null,
  autoLaunch = false,
  allowInsideModalId = null,
  onComplete = null,
  onSkip = null,
  onDisableAuto = null,
  onClose = null
} = {}) {
  if (autoLaunch && !canAutoLaunchSpotlight({ allowInsideModalId, state })) {
    return null;
  }
  closeActiveSpotlight('restart');

  const validSteps = Array.isArray(steps) ? steps.filter(Boolean) : [];
  if (validSteps.length === 0) return null;

  const host = mountRoot || (typeof document !== 'undefined' ? document.body : null);
  if (!host || typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }

  let stepIdx = 0;
  let active = true;
  let rafId = 0;
  const settleTimers = [];

  const root = document.createElement('div');
  root.id = 'tut-spotlight-root';
  root.className = 'tut-spotlight-root';
  root.setAttribute?.('data-tut-active', '1');
  if (root.dataset) {
    root.dataset.tutActive = '1';
    if (tourKey) root.dataset.tourKey = tourKey;
  }
  if (tourKey) root.setAttribute?.('data-tour-key', tourKey);

  const maskId = `tut-mask-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  root.innerHTML = `
    <svg class="tut-spotlight-svg" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <mask id="${maskId}">
          <rect class="tut-mask-bg" x="0" y="0" width="100%" height="100%" fill="white" />
          <rect class="tut-mask-hole" x="0" y="0" width="0" height="0" rx="14" ry="14" fill="black" />
        </mask>
      </defs>
      <rect class="tut-dim-rect" x="0" y="0" width="100%" height="100%" fill="rgba(10, 6, 4, 0.78)" mask="url(#${maskId})" />
    </svg>
    <div class="tut-blocker tut-blocker-top"></div>
    <div class="tut-blocker tut-blocker-bottom"></div>
    <div class="tut-blocker tut-blocker-left"></div>
    <div class="tut-blocker tut-blocker-right"></div>
    <div class="tut-blocker tut-blocker-center"></div>
    <div class="tut-spotlight-ring" aria-hidden="true"></div>
    <div class="tut-spotlight-cursor" aria-hidden="true"></div>
    <div class="tut-spotlight-card" role="dialog" aria-modal="true" aria-live="polite">
      <div class="tut-card-head">
        <span id="tut-step-badge" class="tut-step-badge">1/${validSteps.length}</span>
        <div class="tut-card-titles">
          <strong id="tut-card-title" class="tut-card-title"></strong>
          <small id="tut-card-sub" class="tut-card-sub"></small>
        </div>
      </div>
      <p id="tut-card-body" class="tut-card-body"></p>
      <div class="tut-card-actions">
        <button id="tut-btn-skip" type="button" class="btn btn-secondary tut-btn-sm">Lewati</button>
        <div class="tut-card-nav">
          <button id="tut-btn-prev" type="button" class="btn btn-secondary tut-btn-sm">← Kembali</button>
          <button id="tut-btn-next" type="button" class="btn btn-gold tut-btn-sm">Lanjut →</button>
        </div>
      </div>
      ${
        state || onDisableAuto
          ? `<div class="tut-card-footer-opt">
              <button id="tut-btn-disable-all" type="button" class="tut-disable-link">Matikan tur otomatis</button>
            </div>`
          : ''
      }
    </div>
  `;

  if (typeof host.appendChild === 'function') {
    host.appendChild(root);
  }

  const els = {
    svg: root.querySelector('.tut-spotlight-svg'),
    maskHole: root.querySelector('.tut-mask-hole'),
    ring: root.querySelector('.tut-spotlight-ring'),
    cursor: root.querySelector('.tut-spotlight-cursor'),
    card: root.querySelector('.tut-spotlight-card'),
    badge: root.querySelector('#tut-step-badge'),
    title: root.querySelector('#tut-card-title'),
    sub: root.querySelector('#tut-card-sub'),
    body: root.querySelector('#tut-card-body'),
    btnSkip: root.querySelector('#tut-btn-skip'),
    btnPrev: root.querySelector('#tut-btn-prev'),
    btnNext: root.querySelector('#tut-btn-next'),
    btnDisableAll: root.querySelector('#tut-btn-disable-all'),
    bTop: root.querySelector('.tut-blocker-top'),
    bBottom: root.querySelector('.tut-blocker-bottom'),
    bLeft: root.querySelector('.tut-blocker-left'),
    bRight: root.querySelector('.tut-blocker-right'),
    bCenter: root.querySelector('.tut-blocker-center')
  };

  const blockEvent = (e) => {
    if (!e) return;
    e.preventDefault?.();
    e.stopPropagation?.();
  };
  for (const b of [els.bTop, els.bBottom, els.bLeft, els.bRight, els.bCenter]) {
    if (!b) continue;
    b.onclick = blockEvent;
    b.addEventListener?.('pointerdown', blockEvent);
    b.addEventListener?.('mousedown', blockEvent);
  }

  function querySingleSelector(sel) {
    if (!sel) return null;
    const fromScope = scope && typeof scope.querySelector === 'function' ? scope.querySelector(sel) : null;
    if (fromScope) return fromScope;
    if (typeof document !== 'undefined' && typeof document.querySelector === 'function') {
      return document.querySelector(sel);
    }
    return null;
  }

  function resolveTargets(step) {
    if (!step) return [];
    if (step.element) return [step.element];
    if (Array.isArray(step.selectors) && step.selectors.length > 0) {
      const found = step.selectors.map((sel) => querySingleSelector(sel)).filter(Boolean);
      if (found.length > 0) return found;
    }
    const single = querySingleSelector(step.selector);
    if (single) return [single];
    if (step.fallbackSelector) {
      const fb = querySingleSelector(step.fallbackSelector);
      if (fb) return [fb];
    }
    return [];
  }

  function getUnionRect(targets) {
    const rects = targets
      .map((el) => (el && typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null))
      .filter((r) => r && (r.width > 0 || r.height > 0));
    if (rects.length === 0) return null;
    const left = Math.min(...rects.map((r) => r.left));
    const top = Math.min(...rects.map((r) => r.top));
    const right = Math.max(...rects.map((r) => (Number.isFinite(r.right) ? r.right : r.left + r.width)));
    const bottom = Math.max(...rects.map((r) => (Number.isFinite(r.bottom) ? r.bottom : r.top + r.height)));
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  }

  function applyBoxStyle(el, x, y, w, h) {
    if (!el || !el.style) return;
    el.style.left = `${Math.max(0, Math.round(x))}px`;
    el.style.top = `${Math.max(0, Math.round(y))}px`;
    el.style.width = `${Math.max(0, Math.round(w))}px`;
    el.style.height = `${Math.max(0, Math.round(h))}px`;
  }

  function updateGeometry() {
    if (!active) return;
    const step = validSteps[stepIdx];
    if (!step) return;

    const vw = typeof window !== 'undefined' && window.innerWidth ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 720;

    const targets = resolveTargets(step);
    let rect = getUnionRect(targets);
    if (rect && step.canvasRect) {
      rect = projectCanvasSubRect(rect, step.canvasRect);
    }
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      rect = { left: vw * 0.35, top: vh * 0.25, width: 260, height: 150, right: vw * 0.35 + 260, bottom: vh * 0.25 + 150 };
    }

    const cardRect = els.card && typeof els.card.getBoundingClientRect === 'function' ? els.card.getBoundingClientRect() : null;
    const cardSize = {
      width: cardRect && cardRect.width > 80 ? cardRect.width : 330,
      height: cardRect && cardRect.height > 60 ? cardRect.height : 178
    };

    const layout = computeSpotlightLayout(rect, { width: vw, height: vh }, cardSize, {
      padding: step.padding ?? 8,
      shape: step.shape || 'rounded',
      preferredSide: step.preferredSide
    });

    const { hole, card, cursor } = layout;

    if (els.svg && typeof els.svg.setAttribute === 'function') {
      els.svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    }
    if (els.maskHole && typeof els.maskHole.setAttribute === 'function') {
      els.maskHole.setAttribute('x', String(hole.x));
      els.maskHole.setAttribute('y', String(hole.y));
      els.maskHole.setAttribute('width', String(hole.w));
      els.maskHole.setAttribute('height', String(hole.h));
      els.maskHole.setAttribute('rx', String(hole.rx));
      els.maskHole.setAttribute('ry', String(hole.rx));
    }

    if (els.ring && els.ring.style) {
      applyBoxStyle(els.ring, hole.x, hole.y, hole.w, hole.h);
      els.ring.style.borderRadius = `${hole.rx}px`;
    }

    // 4 outer click-blockers around the spotlight cutout
    applyBoxStyle(els.bTop, 0, 0, vw, hole.y);
    applyBoxStyle(els.bBottom, 0, hole.y + hole.h, vw, Math.max(0, vh - (hole.y + hole.h)));
    applyBoxStyle(els.bLeft, 0, hole.y, hole.x, hole.h);
    applyBoxStyle(els.bRight, hole.x + hole.w, hole.y, Math.max(0, vw - (hole.x + hole.w)), hole.h);

    if (els.bCenter && els.bCenter.style) {
      applyBoxStyle(els.bCenter, hole.x, hole.y, hole.w, hole.h);
      els.bCenter.style.pointerEvents = step.allowTargetClick ? 'none' : 'auto';
    }

    if (els.cursor && els.cursor.style) {
      els.cursor.style.left = `${cursor.x}px`;
      els.cursor.style.top = `${cursor.y}px`;
      if (els.cursor.dataset) els.cursor.dataset.dir = cursor.dir;
      els.cursor.setAttribute?.('data-dir', cursor.dir);
      els.cursor.innerHTML = buildPixelCursorSvg(cursor.dir);
    }

    if (els.card && els.card.style) {
      els.card.style.left = `${card.x}px`;
      els.card.style.top = `${card.y}px`;
      els.card.style.width = `${card.w}px`;
      if (els.card.dataset) els.card.dataset.side = card.side;
    }
  }

  function clearSettleTimers() {
    while (settleTimers.length > 0) {
      clearTimeout(settleTimers.pop());
    }
  }

  function scheduleReposition() {
    if (!active) return;
    if (rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateGeometry();
      });
    } else {
      updateGeometry();
    }
  }

  function renderStep() {
    if (!active) return;
    clearSettleTimers();

    const step = validSteps[stepIdx];
    if (!step) return;
    if (typeof step.onEnter === 'function') step.onEnter();

    if (els.badge) els.badge.textContent = `${stepIdx + 1}/${validSteps.length}`;
    if (els.title) els.title.textContent = step.title || '';
    if (els.sub) {
      els.sub.textContent = step.subtitle || '';
      if (els.sub.style) els.sub.style.display = step.subtitle ? 'block' : 'none';
    }
    if (els.body) els.body.innerHTML = step.body || '';
    if (els.btnPrev) {
      els.btnPrev.disabled = stepIdx === 0;
      if (els.btnPrev.style) els.btnPrev.style.display = stepIdx === 0 ? 'none' : 'inline-flex';
    }
    if (els.btnNext) {
      els.btnNext.textContent = stepIdx < validSteps.length - 1 ? 'Lanjut →' : 'Selesai ✓';
    }

    if (root.dataset) root.dataset.stepIndex = String(stepIdx);

    const targets = resolveTargets(step);
    const primaryTarget = targets[0] || null;
    const vh = typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 720;
    const unionRect = getUnionRect(targets);
    if (primaryTarget && unionRect) {
      const scrollParent = findScrollableAncestor(primaryTarget);
      if (isRectNeedsScroll(unionRect, scrollParent, vh) && typeof primaryTarget.scrollIntoView === 'function') {
        try {
          primaryTarget.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        } catch {
          primaryTarget.scrollIntoView();
        }
        // Re-sync cleanly while smooth scroll settles
        for (const ms of [120, 260, 420]) {
          settleTimers.push(setTimeout(() => updateGeometry(), ms));
        }
      }
    }

    updateGeometry();
    scheduleReposition();
  }

  function handleKeydown(e) {
    if (!active || !e) return;
    if (e.key === 'Escape') {
      e.preventDefault?.();
      e.stopPropagation?.();
      controller.skip();
    } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
      e.preventDefault?.();
      e.stopPropagation?.();
      controller.next();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault?.();
      e.stopPropagation?.();
      controller.prev();
    }
  }

  function cleanup(reason) {
    if (!active) return;
    active = false;
    clearSettleTimers();
    if (rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('resize', scheduleReposition);
      window.removeEventListener('scroll', scheduleReposition, true);
      window.removeEventListener('keydown', handleKeydown, true);
    }
    if (typeof root.remove === 'function') {
      root.remove();
    } else if (root.parentNode && typeof root.parentNode.removeChild === 'function') {
      root.parentNode.removeChild(root);
    }
    if (activeController === controller) {
      activeController = null;
    }
    if (typeof onClose === 'function') onClose(reason);
  }

  const controller = {
    next() {
      if (!active) return;
      sfx.click();
      if (stepIdx < validSteps.length - 1) {
        stepIdx += 1;
        renderStep();
      } else {
        this.finish();
      }
    },
    prev() {
      if (!active || stepIdx <= 0) return;
      sfx.click();
      stepIdx -= 1;
      renderStep();
    },
    skip() {
      if (!active) return;
      sfx.click();
      cleanup('skip');
      if (typeof onSkip === 'function') onSkip();
    },
    disableAuto() {
      if (!active) return;
      sfx.click();
      if (state) setTutorialAutoDisabled(state, true);
      cleanup('disable_auto');
      if (typeof onDisableAuto === 'function') onDisableAuto();
    },
    finish() {
      if (!active) return;
      cleanup('complete');
      if (typeof onComplete === 'function') onComplete();
    },
    close(reason = 'dismiss') {
      cleanup(reason);
    },
    reposition() {
      updateGeometry();
    },
    getIndex: () => stepIdx,
    getTotal: () => validSteps.length,
    getTourKey: () => tourKey,
    isActive: () => active,
    getRoot: () => root
  };

  if (els.btnNext) els.btnNext.onclick = () => controller.next();
  if (els.btnPrev) els.btnPrev.onclick = () => controller.prev();
  if (els.btnSkip) els.btnSkip.onclick = () => controller.skip();
  if (els.btnDisableAll) els.btnDisableAll.onclick = () => controller.disableAuto();

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('resize', scheduleReposition, { passive: true });
    window.addEventListener('scroll', scheduleReposition, { capture: true, passive: true });
    window.addEventListener('keydown', handleKeydown, true);
  }

  activeController = controller;
  renderStep();
  return controller;
}
