// Pointer and keyboard input: which thing the pointer is over, and what a
// click means. Hit areas live here and the renderer imports them, so what you
// see is exactly what you can click. Clicks go straight to the callback the
// caller gives — a point and click game needs no per-frame input queue.
import { FIELD, HUD } from './config.js';
import { SCENES } from './story.js';

/** Mara's clickable box, in playfield coordinates, drawn around her feet. */
export const MARA_BOX = { w: 96, h: 136 };

/** The hint button, top right of the bar. */
export const HINT_BUTTON = { x: 1052, y: 8, w: 212, h: 38 };

/** The title screen's big start button, and the win screen's play-again button. */
export const START_BUTTON = { x: 490, y: 470, w: 300, h: 64 };
export const AGAIN_BUTTON = { x: 490, y: 540, w: 300, h: 64 };

const SLOT_COUNT = 4;
const SLOTS_WIDTH = SLOT_COUNT * HUD.slotSize + (SLOT_COUNT - 1) * HUD.slotGap;

/** The inventory slot's rectangle, in playfield coordinates. */
export function inventorySlot(index) {
  const x = (FIELD.width - SLOTS_WIDTH) / 2 + index * (HUD.slotSize + HUD.slotGap);
  return { x, y: HUD.inventoryTop + 6, w: HUD.slotSize, h: HUD.slotSize };
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

export function createInput(canvas, onAction) {
  let hover = { kind: null, id: null, index: -1 };
  let boundWorld = null;

  /** Client pixels to playfield coordinates, mirroring the renderer's fit. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return { x: (clientX - rect.left - ox) / scale, y: (clientY - rect.top - oy) / scale };
  }

  /** What is under a playfield point, given the world state. */
  function pick(point, world) {
    const state = world.state;
    if (state.won) {
      if (inside(point, AGAIN_BUTTON)) return { kind: 'again' };
      return { kind: null };
    }
    if (!state.started) {
      if (inside(point, START_BUTTON)) return { kind: 'start' };
      return { kind: null };
    }
    if (inside(point, HINT_BUTTON)) return { kind: 'hint' };
    if (point.y >= HUD.inventoryTop) {
      for (let index = 0; index < SLOT_COUNT; index += 1) {
        if (inside(point, inventorySlot(index))) return { kind: 'inventory', index };
      }
      return { kind: null };
    }
    const scene = SCENES[state.scene];
    const mara = { x: scene.mara.x - MARA_BOX.w / 2, y: scene.mara.y - MARA_BOX.h, w: MARA_BOX.w, h: MARA_BOX.h };
    if (inside(point, mara)) return { kind: 'mara' };
    for (const hotspot of scene.hotspots) {
      if (inside(point, hotspot)) return { kind: 'hotspot', id: hotspot.id };
    }
    return { kind: null };
  }

  function updateHover(event, world) {
    const point = toField(event.clientX, event.clientY);
    const next = pick(point, world);
    hover = { kind: next.kind, id: next.id ?? null, index: next.index ?? -1 };
    canvas.style.cursor = next.kind ? 'pointer' : 'default';
    return next;
  }

  canvas.addEventListener('pointermove', (event) => {
    if (boundWorld) updateHover(event, boundWorld);
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (!boundWorld) return;
    const action = updateHover(event, boundWorld);
    if (action.kind) onAction(action);
  });

  function onKey(event, world) {
    const state = world.state;
    if (event.key === 'Escape' && state.selected) {
      state.selected = null;
      return true;
    }
    if (event.key >= '1' && event.key <= '4' && state.started && !state.won) {
      onAction({ kind: 'inventory', index: Number(event.key) - 1 });
      return true;
    }
    if ((event.key === ' ' || event.key === 'Enter') && !state.started) {
      onAction({ kind: 'start' });
      return true;
    }
    return false;
  }

  return {
    /** The thing the pointer is over right now (for hover labels). */
    get hover() { return hover; },
    /** Stage a hover (screenshot mode): show a hotspot's label without a mouse. */
    setHover(next) { hover = { kind: next.kind ?? null, id: next.id ?? null, index: next.index ?? -1 }; },
    /** Bind the world the pick function reads; called once by main.js. */
    bind(world) { boundWorld = world; },
    key(event, world) { return onKey(event, world); },
    toField,
    pick,
  };
}
