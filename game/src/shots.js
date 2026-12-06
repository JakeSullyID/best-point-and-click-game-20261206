// The screenshot scenes behind ?shot=start|cliff|room|lamp|win. Each one plays
// the real rules forward from a fresh world, calling the same clickHotspot()
// a player's mouse calls, so the frame is what a real game really looks like
// at that moment — and the same name always gives the same frame.
import { ITEM_CLOTH, ITEM_FLINT, ITEM_KEY, ITEM_OIL } from './story.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

/**
 * Set `world` to the named scene and return the screen to draw over it, the
 * best score to show, and the hotspot to hover (its label shows in the shot).
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'cliff' && name !== 'room' && name !== 'lamp' && name !== 'win') {
    return { screen: SCREEN_TITLE, best: 0, hover: { kind: null, id: null, index: -1 } };
  }
  world.start();
  // The cliff path: key from the crate, oil from the rowboat.
  world.clickHotspot('crate', null);
  world.clickHotspot('rowboat', null);
  if (name === 'cliff') {
    return { screen: SCREEN_PLAY, best: 0, hover: { kind: 'hotspot', id: 'door' } };
  }
  // Into the keeper's room: unlock the door, take flint and cloth, read the logbook.
  world.clickHotspot('door', ITEM_KEY);
  world.clickHotspot('door', null);
  world.clickHotspot('workbench', null);
  world.clickHotspot('shelf', null);
  world.clickHotspot('logbook', null);
  if (name === 'room') {
    return { screen: SCREEN_PLAY, best: 0, hover: { kind: 'hotspot', id: 'logbook' } };
  }
  // Up to the lamp room: clean the lens, fill the lamp, light it.
  world.clickHotspot('stairs', null);
  world.clickHotspot('lens', ITEM_CLOTH);
  world.clickHotspot('lamp', ITEM_OIL);
  world.clickHotspot('lamp', ITEM_FLINT);
  if (name === 'lamp') {
    return { screen: SCREEN_PLAY, best: 0, hover: { kind: 'hotspot', id: 'lever' } };
  }
  // The signal: pull the lever and win. A staged win still took a few
  // minutes of real play, so the clock shows that, not 0:00.
  world.clickHotspot('lever', null);
  world.state.elapsed = 287;
  return { screen: SCREEN_WIN, best: world.state.score, hover: { kind: null, id: null, index: -1 } };
}
