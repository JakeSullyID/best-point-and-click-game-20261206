// The game's rules and state, with no drawing and no browser in it: the scene
// Mara is in, what she carries, what is solved, the score, and the dialogue
// line. clickHotspot() is the one entry point for every click on the scene —
// the mouse handler and the screenshot stager both call it, so a staged
// screenshot plays the real rules. Nothing here allocates after createWorld
// returns, except the short dialogue strings each action sets.
import { ITEMS, ITEM_CLOTH, ITEM_FLINT, ITEM_KEY, ITEM_OIL, OBJECTIVES, SCENES, SCENE_CLIFF, SCENE_LAMP, SCENE_ROOM, INTRO_LINE, nextHint } from './story.js';
import { POINTS } from './config.js';

export const EVENT_TAKE = 1;
export const EVENT_SOLVE = 2;
export const EVENT_WIN = 4;
export const EVENT_TRAVEL = 8;

const WRONG_USE = (item) => `Mara: "No — the ${ITEMS[item].name.toLowerCase()} won't help there."`;

/** The flags every objective, hint and look-line reads. */
function freshFlags() {
  return {
    hasKey: false, hasOil: false, hasFlint: false, hasCloth: false,
    doorUnlocked: false, readLogbook: false,
    lensClean: false, lampFilled: false, lampLit: false,
  };
}

export function createWorld() {
  const flags = freshFlags();
  const state = {
    scene: SCENE_CLIFF,
    started: false,
    won: false,
    inventory: [],
    selected: null,
    score: 0,
    scored: {},
    dialogue: INTRO_LINE,
    elapsed: 0,
    beamAngle: -0.5,
  };

  function reset() {
    Object.assign(flags, freshFlags());
    state.scene = SCENE_CLIFF;
    state.started = false;
    state.won = false;
    state.inventory = [];
    state.selected = null;
    state.score = 0;
    state.scored = {};
    state.dialogue = INTRO_LINE;
    state.elapsed = 0;
    state.beamAngle = -0.5;
  }

  /** Add points once for `key`, and remember the breakdown for the win screen. */
  function award(key, label) {
    if (state.scored[key]) return 0;
    state.scored[key] = { label, points: POINTS[key] };
    state.score += POINTS[key];
    return POINTS[key];
  }

  function take(item, key, label, line) {
    state.inventory.push(item);
    award(key, label);
    state.dialogue = line;
    return EVENT_TAKE | EVENT_SOLVE;
  }

  function lookAt(hotspot) {
    state.dialogue = hotspot.look(flags);
    return 0;
  }

  function travel(scene) {
    state.scene = scene;
    state.selected = null;
    return EVENT_TRAVEL;
  }

  /**
   * One click on hotspot `id` of the current scene, with `item` the selected
   * inventory item's id or null. Sets the dialogue, mutates the flags, and
   * returns what happened as bit flags.
   */
  function clickHotspot(id, item) {
    const scene = SCENES[state.scene];
    const hotspot = scene.hotspots.find((h) => h.id === id);
    if (!hotspot) return 0;

    switch (id) {
      case 'crate':
        if (!flags.hasKey) {
          flags.hasKey = true;
          return take(ITEM_KEY, 'takeKey', 'Found the brass key', 'Mara: "The brass key — heavy, salt-stained, still warm from the crate."');
        }
        return lookAt(hotspot);
      case 'rowboat':
        if (!flags.hasOil) {
          flags.hasOil = true;
          return take(ITEM_OIL, 'takeOil', 'Found the oil can', 'Mara: "The oil can — half full. Enough to fill the great lamp."');
        }
        return lookAt(hotspot);
      case 'door':
        if (!flags.doorUnlocked) {
          if (item === ITEM_KEY) {
            flags.doorUnlocked = true;
            state.selected = null;
            award('unlockDoor', 'Unlocked the door');
            state.dialogue = 'Mara: "The key turns — the door swings open on the stairs within."';
            return EVENT_SOLVE;
          }
          if (item) { state.dialogue = WRONG_USE(item); return 0; }
          return lookAt(hotspot);
        }
        state.dialogue = 'Mara: "Inside — the stairs, the workbench, the smell of oil and old wood."';
        return travel(SCENE_ROOM);
      case 'workbench':
        if (!flags.hasFlint) {
          flags.hasFlint = true;
          return take(ITEM_FLINT, 'takeFlint', 'Found the flint striker', 'Mara: "The flint striker — one good strike and it throws a spark."');
        }
        return lookAt(hotspot);
      case 'shelf':
        if (!flags.hasCloth) {
          flags.hasCloth = true;
          return take(ITEM_CLOTH, 'takeCloth', 'Found the lens cloth', 'Mara: "The lens cloth, soft and dry. The great lens will shine again."');
        }
        return lookAt(hotspot);
      case 'logbook':
        if (!flags.readLogbook) {
          flags.readLogbook = true;
          award('readLogbook', 'Read the logbook');
          state.dialogue = 'Mara: "Oil first, then flint — and the lens must be clean or the beam scatters. My own handwriting."';
          return EVENT_SOLVE;
        }
        return lookAt(hotspot);
      case 'stairs':
        if (item) { state.dialogue = WRONG_USE(item); return 0; }
        state.dialogue = 'Mara: "Ninety-nine steps, and the wind in the stairwell."';
        return travel(SCENE_LAMP);
      case 'lens':
        if (item === ITEM_CLOTH && !flags.lensClean) {
          flags.lensClean = true;
          state.selected = null;
          award('cleanLens', 'Cleaned the Fresnel lens');
          state.dialogue = 'Mara: "The cloth comes away black — and the lens gleams, every prism clear."';
          return EVENT_SOLVE;
        }
        if (item) { state.dialogue = WRONG_USE(item); return 0; }
        return lookAt(hotspot);
      case 'lamp':
        if (item === ITEM_OIL && !flags.lampFilled) {
          flags.lampFilled = true;
          state.selected = null;
          award('fillLamp', 'Filled the great lamp');
          state.dialogue = 'Mara: "Oil glugs into the reservoir. Full — it only wants a spark now."';
          return EVENT_SOLVE;
        }
        if (item === ITEM_FLINT && !flags.lampFilled) {
          state.dialogue = 'Mara: "A spark in a dry lamp is nothing. Oil first."';
          return 0;
        }
        if (item === ITEM_FLINT && !flags.lampLit) {
          flags.lampLit = true;
          state.selected = null;
          award('lightLamp', 'Lit the great lamp');
          state.dialogue = 'Mara: "The flint catches — the wick takes — the lamp is alive!"';
          return EVENT_SOLVE;
        }
        if (item) { state.dialogue = WRONG_USE(item); return 0; }
        return lookAt(hotspot);
      case 'lever':
        if (flags.lampLit && flags.lensClean) {
          state.won = true;
          state.selected = null;
          award('signalBoat', 'Signalled the boat home');
          state.dialogue = 'Mara: "The lever pulls — the beam sweeps out — and the KM Cahaya answers!"';
          return EVENT_WIN;
        }
        if (item) { state.dialogue = WRONG_USE(item); return 0; }
        return lookAt(hotspot);
      default:
        if (item) { state.dialogue = WRONG_USE(item); return 0; }
        return lookAt(hotspot);
    }
  }

  /** Click an inventory slot: select the item, or put it back down. */
  function clickInventory(index) {
    const item = state.inventory[index];
    if (!item) return 0;
    state.selected = state.selected === item ? null : item;
    state.dialogue = state.selected
      ? `Mara: "${ITEMS[item].name} — ${ITEMS[item].blurb}"`
      : 'Mara: "Put away. What next?"';
    return 0;
  }

  /** Click Mara herself, or the hint button: she says what to do next. */
  function askMara() {
    state.dialogue = nextHint(flags);
    return 0;
  }

  function start() {
    state.started = true;
    state.dialogue = INTRO_LINE;
  }

  /** The objectives with their done state, for the checklist. */
  function objectives() {
    const done = {
      key: flags.hasKey,
      door: flags.doorUnlocked,
      lens: flags.lensClean,
      lamp: flags.lampLit,
      signal: state.won,
    };
    return OBJECTIVES.map((o) => ({ ...o, done: done[o.id] }));
  }

  /** One fixed step: the clock and the lamp beam's slow sweep. */
  function step(dt) {
    if (state.started && !state.won) state.elapsed += dt;
    if (state.lampLit || state.won) state.beamAngle += dt * 0.35;
  }

  return { state, flags, reset, start, clickHotspot, clickInventory, askMara, objectives, step };
}
