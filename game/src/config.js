// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends
// on the screen size.

export const FIELD = { width: 1280, height: 720 };

// Layout of the chrome every scene shares.
export const HUD = {
  barTop: 0, barHeight: 54,
  dialogueTop: 556, dialogueHeight: 64,
  inventoryTop: 628, inventoryHeight: 92,
  slotSize: 72, slotGap: 10,
};

export const PALETTE = {
  backdrop: '#0a0e1a',
  nightSkyTop: '#0b1030',
  nightSkyBottom: '#233258',
  moon: '#f5eeda',
  moonGlow: 'rgba(245, 238, 218, 0.25)',
  seaDeep: '#12233d',
  seaLight: '#1d3a5f',
  seaFoam: '#9fc4e8',
  cliff: '#3a3348',
  cliffDark: '#2a2438',
  grass: '#2e4a33',
  path: '#6b5a44',
  lighthouseWhite: '#f2ede2',
  lighthouseRed: '#b8452f',
  lighthouseDoor: '#4a3220',
  wood: '#6d4c2f',
  woodDark: '#4a3220',
  woodLight: '#8a6a42',
  brass: '#d9a441',
  brassDark: '#9c7327',
  lampGlow: '#ffd76a',
  lampHot: '#fff3c4',
  text: '#f2ede2',
  muted: '#b9c0d4',
  dialogueBg: 'rgba(10, 14, 26, 0.82)',
  dialogueBorder: '#3d4a6b',
  inventoryBg: '#141a2e',
  inventorySlot: '#1e2742',
  inventorySlotSel: '#d9a441',
  panel: 'rgba(16, 22, 42, 0.94)',
  panelBorder: '#d9a441',
  accent: '#d9a441',
  raincoat: '#e8b93c',
  raincoatDark: '#b98f22',
  skin: '#e8b98d',
  hotspot: '#ffd76a',
  hotspotRing: 'rgba(255, 215, 106, 0.85)',
  check: '#7fd08a',
  danger: '#e5534b',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'last-light-tanjung-bay.best';

/** Points for each scored action; the win screen shows the breakdown. */
export const POINTS = {
  takeKey: 10,
  takeOil: 10,
  unlockDoor: 10,
  takeFlint: 10,
  takeCloth: 10,
  readLogbook: 5,
  cleanLens: 15,
  fillLamp: 15,
  lightLamp: 15,
  signalBoat: 20,
};
