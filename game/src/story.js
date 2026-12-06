// The game's content: its three scenes, every hotspot's place and words, the
// four things Mara can carry, and the lines she says. No rules live here —
// world.js decides what a click does; this file only says what is where and
// what it says. Coordinates are in the 1280x720 playfield.

export const SCENE_CLIFF = 'cliff';
export const SCENE_ROOM = 'room';
export const SCENE_LAMP = 'lamp';

export const ITEM_KEY = 'key';
export const ITEM_OIL = 'oil';
export const ITEM_FLINT = 'flint';
export const ITEM_CLOTH = 'cloth';

export const ITEMS = {
  [ITEM_KEY]: { name: 'Brass Key', blurb: 'Heavy, salt-stained, still warm from the crate.' },
  [ITEM_OIL]: { name: 'Oil Can', blurb: 'Lamp oil, half full. Smells of kerosene and rain.' },
  [ITEM_FLINT]: { name: 'Flint Striker', blurb: 'Flint and steel. One good strike makes a spark.' },
  [ITEM_CLOTH]: { name: 'Lens Cloth', blurb: 'Soft, dry, folded square. Made for glass.' },
};

/** The five objectives on the checklist, each with the flag that completes it. */
export const OBJECTIVES = [
  { id: 'key', label: 'Find the brass key' },
  { id: 'door', label: 'Unlock the lighthouse door' },
  { id: 'lens', label: 'Clean the Fresnel lens' },
  { id: 'lamp', label: 'Light the great lamp' },
  { id: 'signal', label: 'Signal the boat home' },
];

export const INTRO_LINE =
  'Mara: "Dawn in an hour, the lamp dark, and the KM Cahaya lost in the fog. I have to relight it — tonight."';

export const TITLE = {
  name: 'The Last Light',
  place: 'of Tanjung Bay',
  lines: [
    'A point and click adventure. Click the glowing spots to look,',
    'take and use things. Click an item, then click where to use it.',
    'Relight the great lamp and signal the boat home before dawn.',
  ],
  prompt: 'Click to begin',
};

export const WIN_LINES = [
  'The beam sweeps out over the black water — and far below,',
  'the KM Cahaya answers with three short blasts of her horn.',
  'Mara leans on the rail as the first grey light touches the sea.',
  'Tanjung Bay is lit again. The boat is coming home.',
];

/**
 * A hotspot: where it is on its scene, what it is called, and what Mara says
 * when she looks at it. `look` may be a function of the world flags.
 * The rules for using an item on it live in world.js, keyed by `id`.
 */
export const SCENES = {
  [SCENE_CLIFF]: {
    name: 'Cliff Path',
    mara: { x: 330, y: 428 },
    hotspots: [
      {
        id: 'crate', label: 'Supply crate', x: 130, y: 436, w: 150, h: 96,
        look: (f) => (f.hasKey
          ? 'Mara: "Empty now, except for rope and rust. The key was the prize."'
          : 'Mara: "The supply crate. Something brass glints under the rope."'),
      },
      {
        id: 'rowboat', label: 'Old rowboat', x: 900, y: 452, w: 240, h: 84,
        look: (f) => (f.hasOil
          ? 'Mara: "The old boat can stay beached. I have the oil."'
          : 'Mara: "My father\'s rowboat — and look, an oil can tucked under the seat."'),
      },
      {
        id: 'door', label: 'Lighthouse door', x: 648, y: 398, w: 84, h: 158,
        look: (f) => (f.doorUnlocked
          ? 'Mara: "The door stands open. The stairs wait inside."'
          : 'Mara: "Locked fast. The brass key must be around here somewhere."'),
      },
      {
        id: 'gull', label: 'Storm gull', x: 1052, y: 168, w: 90, h: 70,
        look: () => 'Mara: "Even the gull has come in from the sea. The storm is close."',
      },
      {
        id: 'sea', label: 'The foggy sea', x: 60, y: 305, w: 420, h: 60,
        look: () => 'Mara: "Somewhere out there the KM Cahaya is feeling her way home. Blind, without my light."',
      },
    ],
  },
  [SCENE_ROOM]: {
    name: "Keeper's Room",
    mara: { x: 330, y: 430 },
    hotspots: [
      {
        id: 'workbench', label: 'Workbench', x: 96, y: 396, w: 280, h: 130,
        look: (f) => (f.hasFlint
          ? 'Mara: "Wrenches, wicks, and a tin of matches too damp to trust."'
          : 'Mara: "The workbench — and there, the flint striker, right where I left it."'),
      },
      {
        id: 'shelf', label: 'Wall shelf', x: 960, y: 196, w: 180, h: 84,
        look: (f) => (f.hasCloth
          ? 'Mara: "Jars of wicks and grease. Nothing else I need."'
          : 'Mara: "The wall shelf — a clean lens cloth, folded neat. The lens will need it."'),
      },
      {
        id: 'logbook', label: 'Logbook', x: 640, y: 412, w: 230, h: 110,
        look: (f) => (f.readLogbook
          ? 'Mara: "Oil first, then flint — and the lens must be clean or the beam scatters. My own handwriting."'
          : 'Mara: "The logbook, open at my own notes. Worth a read before I climb."'),
      },
      {
        id: 'stairs', label: 'Spiral stairs', x: 1150, y: 150, w: 130, h: 380,
        look: () => 'Mara: "Ninety-nine steps to the lamp room. My knees already know."',
      },
      {
        id: 'window', label: 'Storm window', x: 470, y: 150, w: 220, h: 150,
        look: () => 'Mara: "Rain on the glass, fog below. No lights on the water at all."',
      },
    ],
  },
  [SCENE_LAMP]: {
    name: 'Lamp Room',
    mara: { x: 300, y: 440 },
    hotspots: [
      {
        id: 'lens', label: 'Fresnel lens', x: 540, y: 150, w: 200, h: 210,
        look: (f) => (f.lensClean
          ? 'Mara: "The lens gleams now — every prism clear. The beam will carry for miles."'
          : 'Mara: "The great Fresnel lens, filmed with salt and soot. No light could ever shine through that."'),
      },
      {
        id: 'lamp', label: 'Great lamp', x: 570, y: 372, w: 140, h: 110,
        look: (f) => {
          if (f.lampLit) return 'Mara: "Burning steady and bright. Listen — the oil hums in the wick."';
          if (f.lampFilled) return 'Mara: "Full of oil and ready. It only wants a spark."';
          return 'Mara: "The great lamp, cold and dry. It needs oil before anything else."';
        },
      },
      {
        id: 'lever', label: 'Signal lever', x: 1000, y: 360, w: 90, h: 130,
        look: (f) => {
          if (!f.lampLit) return 'Mara: "The signal lever — but there is no light to signal with yet."';
          if (!f.lensClean) return 'Mara: "Not yet. The beam would scatter in the dirty lens — clean it first."';
          return 'Mara: "The lamp is lit and the lens is clean. One pull, and the boat will see us."';
        },
      },
      {
        id: 'stormwindow', label: 'Storm window', x: 120, y: 150, w: 210, h: 170,
        look: () => 'Mara: "The fog presses on the glass. Somewhere below, a boat is waiting for a light."',
      },
    ],
  },
};

/** Mara's hint for the next unsolved step, used by the hint button and by clicking her. */
export function nextHint(f) {
  if (!f.hasKey) return 'Mara: "The brass key is in the supply crate by the path — I always keep a spare there."';
  if (!f.doorUnlocked) return 'Mara: "The door is locked. The brass key should fit it."';
  if (!f.hasFlint) return 'Mara: "Inside: the flint striker is on the workbench."';
  if (!f.hasCloth) return 'Mara: "The lens cloth is on the wall shelf, folded neat."';
  if (!f.lensClean) return 'Mara: "The lens is filthy — wipe it with the cloth and it will shine."';
  if (!f.lampFilled) return 'Mara: "The lamp is dry. The oil can from the rowboat will fill it."';
  if (!f.lampLit) return 'Mara: "Oil in — now a spark. Strike the flint on the lamp."';
  return 'Mara: "The lamp is lit and the lens is clean. Pull the signal lever!"';
}
