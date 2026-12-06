// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin
// filled with the backdrop colour. Every picture is painted from shapes and
// gradients — no image files, no network. Mara, the hotspots and the inventory
// are drawn from the same data the rules use, so the picture never lies about
// what can be clicked.
import { FIELD, FONT, FONT_UI, HUD, PALETTE } from './config.js';
import { ITEMS, ITEM_CLOTH, ITEM_FLINT, ITEM_KEY, ITEM_OIL, OBJECTIVES, SCENES, SCENE_CLIFF, SCENE_LAMP, SCENE_ROOM, TITLE, WIN_LINES } from './story.js';
import { HINT_BUTTON, MARA_BOX, START_BUTTON, AGAIN_BUTTON, inventorySlot } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

const DIALOGUE_MAX_WIDTH = 1180;

function lcg(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function createRenderer(canvas, getHover) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const random = lcg(20261207);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: 20 + random() * 1240, y: 60 + random() * 220, r: 0.6 + random() * 1.4, tw: random() * Math.PI * 2 });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function font(size, serif) {
    const key = `${size}:${serif ? 's' : 'u'}`;
    if (!fonts.has(key)) fonts.set(key, `${serif ? 'italic ' : ''}${size}px ${serif ? FONT : FONT_UI}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align, serif) {
    context.font = font(size, serif);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function wrapLines(value, maxWidth, size, serif) {
    context.font = font(size, serif);
    const words = value.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (context.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  // ---- shared pieces ----

  function drawStars(now) {
    for (const star of stars) {
      const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(now / 900 + star.tw));
      context.globalAlpha = alpha;
      context.fillStyle = '#e8ecff';
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(x, y) {
    const glow = context.createRadialGradient(x, y, 8, x, y, 90);
    glow.addColorStop(0, PALETTE.moonGlow);
    glow.addColorStop(1, 'rgba(245, 238, 218, 0)');
    context.fillStyle = glow;
    context.fillRect(x - 90, y - 90, 180, 180);
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(x, y, 34, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(180, 170, 140, 0.5)';
    context.beginPath();
    context.arc(x - 10, y - 6, 7, 0, Math.PI * 2);
    context.arc(x + 12, y + 10, 5, 0, Math.PI * 2);
    context.fill();
  }

  function drawSea(y, height, now) {
    const grad = context.createLinearGradient(0, y, 0, y + height);
    grad.addColorStop(0, PALETTE.seaLight);
    grad.addColorStop(1, PALETTE.seaDeep);
    context.fillStyle = grad;
    context.fillRect(0, y, FIELD.width, height);
    context.strokeStyle = 'rgba(159, 196, 232, 0.35)';
    context.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      context.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const wave = y + 12 + row * 18 + Math.sin(x / 90 + now / 700 + row * 2) * 4;
        if (x === 0) context.moveTo(x, wave);
        else context.lineTo(x, wave);
      }
      context.stroke();
    }
    const fog = context.createLinearGradient(0, y, 0, y + height);
    fog.addColorStop(0, 'rgba(200, 214, 235, 0.28)');
    fog.addColorStop(1, 'rgba(200, 214, 235, 0.05)');
    context.fillStyle = fog;
    context.fillRect(0, y, FIELD.width, height);
  }

  /** Mara, the keeper: yellow raincoat, hood, boots, and a small lantern. Feet at (x, y). */
  function drawMara(x, y, now) {
    const sway = Math.sin(now / 1200) * 1.5;
    // Lantern glow.
    const glow = context.createRadialGradient(x + 52, y - 62, 4, x + 52, y - 62, 42);
    glow.addColorStop(0, 'rgba(255, 215, 106, 0.5)');
    glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
    context.fillStyle = glow;
    context.fillRect(x + 10, y - 104, 84, 84);
    // Legs and boots.
    context.fillStyle = '#2c3242';
    context.fillRect(x - 14 + sway, y - 34, 12, 30);
    context.fillRect(x + 4 + sway, y - 34, 12, 30);
    context.fillStyle = '#1a1e2a';
    context.fillRect(x - 16 + sway, y - 8, 16, 8);
    context.fillRect(x + 2 + sway, y - 8, 16, 8);
    // Raincoat.
    context.fillStyle = PALETTE.raincoat;
    context.beginPath();
    context.moveTo(x - 22 + sway, y - 30);
    context.lineTo(x - 16 + sway, y - 96);
    context.lineTo(x + 16 + sway, y - 96);
    context.lineTo(x + 22 + sway, y - 30);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.raincoatDark;
    context.fillRect(x - 22 + sway, y - 34, 44, 6);
    // Belt and buttons.
    context.fillStyle = '#7a5c14';
    context.fillRect(x - 18 + sway, y - 62, 36, 5);
    context.fillStyle = '#3a2c08';
    context.beginPath();
    context.arc(x + sway, y - 78, 2.5, 0, Math.PI * 2);
    context.arc(x + sway, y - 66, 2.5, 0, Math.PI * 2);
    context.fill();
    // Arm to the lantern.
    context.strokeStyle = PALETTE.raincoat;
    context.lineWidth = 9;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x + 12 + sway, y - 88);
    context.lineTo(x + 48, y - 66);
    context.stroke();
    // Lantern.
    context.fillStyle = '#3a2c08';
    context.fillRect(x + 44, y - 74, 10, 14);
    context.fillStyle = PALETTE.lampGlow;
    context.fillRect(x + 46, y - 71, 6, 8);
    // Hood and face.
    context.fillStyle = PALETTE.raincoat;
    context.beginPath();
    context.arc(x + sway, y - 108, 17, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.skin;
    context.beginPath();
    context.arc(x + 4 + sway, y - 106, 10, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#2c3242';
    context.beginPath();
    context.arc(x + 8 + sway, y - 108, 1.8, 0, Math.PI * 2);
    context.fill();
  }

  /** The pulsing gold ring that marks a usable hotspot. */
  function drawHotspotMarker(hotspot, now, hovered) {
    const cx = hotspot.x + hotspot.w / 2;
    const cy = hotspot.y + hotspot.h / 2;
    const pulse = 1 + 0.18 * Math.sin(now / 350);
    context.strokeStyle = PALETTE.hotspotRing;
    context.lineWidth = hovered ? 4 : 2.5;
    context.beginPath();
    context.arc(cx, cy, 13 * pulse, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.hotspot;
    context.beginPath();
    context.arc(cx, cy, 4.5, 0, Math.PI * 2);
    context.fill();
    if (hovered) {
      context.font = font(18, false);
      const label = hotspot.label;
      const width = context.measureText(label).width + 24;
      const lx = Math.max(8, Math.min(FIELD.width - width - 8, cx - width / 2));
      const ly = hotspot.y - 34;
      context.fillStyle = 'rgba(10, 14, 26, 0.92)';
      roundRect(lx, ly, width, 28, 8);
      context.fill();
      context.strokeStyle = PALETTE.accent;
      context.lineWidth = 1.5;
      context.stroke();
      text(label, lx + width / 2, ly + 20, 18, PALETTE.text, 'center');
    }
  }

  // ---- scenes ----

  function drawCliff(state, flags, now) {
    const sky = context.createLinearGradient(0, HUD.barHeight, 0, 320);
    sky.addColorStop(0, PALETTE.nightSkyTop);
    sky.addColorStop(1, PALETTE.nightSkyBottom);
    context.fillStyle = sky;
    context.fillRect(0, HUD.barHeight, FIELD.width, 320 - HUD.barHeight);
    drawStars(now);
    drawMoon(1080, 132);
    drawSea(300, 66, now);
    // Cliff and grass.
    context.fillStyle = PALETTE.cliff;
    context.beginPath();
    context.moveTo(0, 380);
    context.lineTo(180, 356);
    context.lineTo(520, 372);
    context.lineTo(820, 360);
    context.lineTo(1080, 376);
    context.lineTo(1280, 362);
    context.lineTo(1280, HUD.dialogueTop);
    context.lineTo(0, HUD.dialogueTop);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.grass;
    context.beginPath();
    context.moveTo(0, 380);
    context.lineTo(180, 356);
    context.lineTo(520, 372);
    context.lineTo(820, 360);
    context.lineTo(1080, 376);
    context.lineTo(1280, 362);
    context.lineTo(1280, 376);
    context.lineTo(1080, 390);
    context.lineTo(820, 374);
    context.lineTo(520, 386);
    context.lineTo(180, 370);
    context.lineTo(0, 394);
    context.closePath();
    context.fill();
    // Winding path to the door.
    context.fillStyle = PALETTE.path;
    context.beginPath();
    context.moveTo(240, HUD.dialogueTop);
    context.bezierCurveTo(300, 470, 520, 470, 620, 540);
    context.lineTo(720, 540);
    context.bezierCurveTo(640, 480, 420, 470, 360, HUD.dialogueTop);
    context.closePath();
    context.fill();
    // Lighthouse tower.
    context.fillStyle = PALETTE.lighthouseWhite;
    context.beginPath();
    context.moveTo(640, HUD.dialogueTop);
    context.lineTo(652, 150);
    context.lineTo(748, 150);
    context.lineTo(760, HUD.dialogueTop);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.lighthouseRed;
    context.fillRect(646, 250, 108, 46);
    context.fillRect(644, 380, 112, 46);
    // Gallery and lamp room.
    context.fillStyle = '#2c3242';
    context.fillRect(636, 118, 128, 34);
    context.fillStyle = flags.lampLit ? PALETTE.lampHot : '#1d2436';
    context.fillRect(652, 78, 96, 42);
    context.fillStyle = '#2c3242';
    context.fillRect(646, 66, 108, 14);
    context.beginPath();
    context.moveTo(646, 66);
    context.lineTo(700, 44);
    context.lineTo(754, 66);
    context.closePath();
    context.fill();
    if (flags.lampLit) {
      const glow = context.createRadialGradient(700, 99, 6, 700, 99, 130);
      glow.addColorStop(0, 'rgba(255, 215, 106, 0.7)');
      glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
      context.fillStyle = glow;
      context.fillRect(570, -31, 260, 260);
    }
    // Door.
    context.fillStyle = PALETTE.lighthouseDoor;
    context.beginPath();
    context.moveTo(648, HUD.dialogueTop);
    context.lineTo(648, 420);
    context.quadraticCurveTo(690, 388, 732, 420);
    context.lineTo(732, HUD.dialogueTop);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(716, 486, 5, 0, Math.PI * 2);
    context.fill();
    if (flags.doorUnlocked) {
      context.fillStyle = '#0a0e1a';
      context.fillRect(656, 430, 68, 126);
      context.fillStyle = 'rgba(255, 215, 106, 0.25)';
      context.fillRect(656, 430, 68, 126);
    }
    // Supply crate.
    context.fillStyle = PALETTE.wood;
    context.fillRect(130, 470, 150, 86);
    context.fillStyle = PALETTE.woodLight;
    context.fillRect(130, 470, 150, 10);
    context.fillRect(130, 512, 150, 8);
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 3;
    context.strokeRect(130, 470, 150, 86);
    context.beginPath();
    context.moveTo(130, 470);
    context.lineTo(280, 556);
    context.moveTo(280, 470);
    context.lineTo(130, 556);
    context.stroke();
    if (!flags.hasKey) {
      context.fillStyle = PALETTE.brass;
      context.beginPath();
      context.arc(205, 452, 7, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(217, 164, 65, 0.35)';
      context.beginPath();
      context.arc(205, 452, 13, 0, Math.PI * 2);
      context.fill();
    }
    // Rowboat.
    context.fillStyle = '#5a3a22';
    context.beginPath();
    context.moveTo(900, 500);
    context.quadraticCurveTo(1020, 540, 1140, 500);
    context.lineTo(1120, 528);
    context.quadraticCurveTo(1020, 556, 920, 528);
    context.closePath();
    context.fill();
    context.fillStyle = '#7a5230';
    context.fillRect(960, 496, 120, 10);
    if (!flags.hasOil) {
      context.fillStyle = '#a33327';
      context.fillRect(1010, 462, 34, 30);
      context.fillStyle = PALETTE.brass;
      context.fillRect(1010, 456, 12, 8);
    }
    // Gull on a post.
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(1092, 200, 10, 60);
    context.fillStyle = '#eef1f5';
    context.beginPath();
    context.ellipse(1097, 190, 22, 12, -0.2, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(1116, 180, 8, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#d9a441';
    context.beginPath();
    context.moveTo(1122, 180);
    context.lineTo(1132, 183);
    context.lineTo(1122, 186);
    context.closePath();
    context.fill();
    // Sea fog over the cliff edge, left.
    const fog = context.createLinearGradient(0, 300, 0, 400);
    fog.addColorStop(0, 'rgba(200, 214, 235, 0.16)');
    fog.addColorStop(1, 'rgba(200, 214, 235, 0)');
    context.fillStyle = fog;
    context.fillRect(0, 300, 560, 100);
  }

  function drawRoom(state, flags, now) {
    // Warm interior.
    const wall = context.createLinearGradient(0, HUD.barHeight, 0, HUD.dialogueTop);
    wall.addColorStop(0, '#4a3623');
    wall.addColorStop(1, '#33241a');
    context.fillStyle = wall;
    context.fillRect(0, HUD.barHeight, FIELD.width, HUD.dialogueTop - HUD.barHeight);
    context.fillStyle = '#241811';
    context.fillRect(0, 470, FIELD.width, 86);
    context.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    context.lineWidth = 2;
    for (let y = 486; y < HUD.dialogueTop; y += 22) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(FIELD.width, y);
      context.stroke();
    }
    // Hanging lamp glow.
    const glow = context.createRadialGradient(640, 130, 10, 640, 130, 420);
    glow.addColorStop(0, 'rgba(255, 205, 110, 0.28)');
    glow.addColorStop(1, 'rgba(255, 205, 110, 0)');
    context.fillStyle = glow;
    context.fillRect(220, HUD.barHeight, 840, 500);
    context.strokeStyle = '#1a120a';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(640, HUD.barHeight);
    context.lineTo(640, 96);
    context.stroke();
    context.fillStyle = '#2c3242';
    context.beginPath();
    context.moveTo(612, 96);
    context.lineTo(668, 96);
    context.lineTo(656, 128);
    context.lineTo(624, 128);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.lampGlow;
    context.beginPath();
    context.arc(640, 118, 9 + Math.sin(now / 300) * 1.5, 0, Math.PI * 2);
    context.fill();
    // Storm window.
    context.fillStyle = '#101a30';
    context.fillRect(470, 150, 220, 150);
    context.fillStyle = PALETTE.seaLight;
    context.fillRect(478, 158, 204, 60);
    context.strokeStyle = 'rgba(200, 220, 245, 0.5)';
    context.lineWidth = 1.5;
    for (let i = 0; i < 8; i += 1) {
      const rx = 486 + i * 24;
      const ry = 158 + ((now / 25 + i * 53) % 130);
      context.beginPath();
      context.moveTo(rx, ry);
      context.lineTo(rx - 6, ry + 14);
      context.stroke();
    }
    context.fillStyle = '#0a0e1a';
    context.fillRect(478, 236, 204, 56);
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 8;
    context.strokeRect(470, 150, 220, 150);
    context.beginPath();
    context.moveTo(580, 150);
    context.lineTo(580, 300);
    context.moveTo(470, 225);
    context.lineTo(690, 225);
    context.stroke();
    // Workbench.
    context.fillStyle = PALETTE.wood;
    context.fillRect(96, 452, 280, 18);
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(110, 470, 14, 86);
    context.fillRect(348, 470, 14, 86);
    context.fillStyle = '#8a6a42';
    context.fillRect(130, 420, 90, 32);
    context.fillStyle = '#5a3a22';
    context.fillRect(240, 430, 60, 22);
    if (!flags.hasFlint) {
      context.fillStyle = '#9aa2b0';
      context.beginPath();
      context.moveTo(310, 452);
      context.lineTo(340, 436);
      context.lineTo(352, 452);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.brass;
      context.fillRect(318, 428, 26, 6);
    }
    // Wall shelf with jars and the cloth.
    context.fillStyle = PALETTE.wood;
    context.fillRect(960, 272, 180, 12);
    context.fillStyle = '#3d6b4a';
    context.fillRect(980, 228, 34, 44);
    context.fillStyle = '#6b4a3d';
    context.fillRect(1028, 220, 34, 52);
    context.fillStyle = '#4a5a6b';
    context.fillRect(1076, 232, 30, 40);
    if (!flags.hasCloth) {
      context.fillStyle = '#f2ede2';
      context.beginPath();
      context.moveTo(1110, 236);
      context.lineTo(1138, 236);
      context.lineTo(1134, 272);
      context.lineTo(1114, 272);
      context.closePath();
      context.fill();
      context.strokeStyle = '#c9c2b2';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(1114, 248);
      context.lineTo(1136, 248);
      context.moveTo(1116, 260);
      context.lineTo(1134, 260);
      context.stroke();
    }
    // Desk and logbook.
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(640, 470, 230, 16);
    context.fillRect(656, 486, 14, 70);
    context.fillRect(840, 486, 14, 70);
    context.fillStyle = '#efe6c8';
    context.beginPath();
    context.moveTo(700, 442);
    context.lineTo(800, 442);
    context.lineTo(812, 470);
    context.lineTo(688, 470);
    context.closePath();
    context.fill();
    context.strokeStyle = '#8a7a5a';
    context.lineWidth = 1.5;
    for (let i = 0; i < 4; i += 1) {
      context.beginPath();
      context.moveTo(712, 450 + i * 6);
      context.lineTo(788, 450 + i * 6);
      context.stroke();
    }
    context.fillStyle = '#2c3242';
    context.fillRect(830, 440, 10, 30);
    context.fillStyle = PALETTE.lampGlow;
    context.beginPath();
    context.arc(835, 436, 6, 0, Math.PI * 2);
    context.fill();
    // Spiral stairs, right, climbing to the lamp room.
    context.fillStyle = '#241811';
    context.fillRect(1150, 150, 130, 406);
    for (let i = 0; i < 9; i += 1) {
      const sy = 524 - i * 38;
      context.fillStyle = i % 2 ? '#5a4028' : '#6d4c2f';
      context.fillRect(1156 + i * 7, sy, 118 - i * 7, 14);
    }
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(1162, 516);
    context.lineTo(1272, 196);
    context.stroke();
    context.fillStyle = 'rgba(255, 205, 110, 0.35)';
    context.fillRect(1150, 150, 130, 40);
    // Rug.
    context.fillStyle = '#5a2e2e';
    context.beginPath();
    context.ellipse(560, 530, 180, 18, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#d9a441';
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse(560, 530, 150, 12, 0, 0, Math.PI * 2);
    context.stroke();
  }

  function drawLampRoom(state, flags, now) {
    // Round room, night outside.
    const wall = context.createLinearGradient(0, HUD.barHeight, 0, HUD.dialogueTop);
    wall.addColorStop(0, '#1c2438');
    wall.addColorStop(1, '#121826');
    context.fillStyle = wall;
    context.fillRect(0, HUD.barHeight, FIELD.width, HUD.dialogueTop - HUD.barHeight);
    context.fillStyle = '#0d1322';
    context.fillRect(0, 500, FIELD.width, 56);
    // Windows with the storm sea.
    for (const wx of [120, 920]) {
      context.fillStyle = '#0a1226';
      context.beginPath();
      context.moveTo(wx, 320);
      context.lineTo(wx, 180);
      context.quadraticCurveTo(wx + 105, 130, wx + 210, 180);
      context.lineTo(wx + 210, 320);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.seaLight;
      context.beginPath();
      context.moveTo(wx + 10, 320);
      context.lineTo(wx + 10, 200);
      context.quadraticCurveTo(wx + 105, 150, wx + 200, 200);
      context.lineTo(wx + 200, 320);
      context.closePath();
      context.fill();
      context.strokeStyle = 'rgba(200, 220, 245, 0.45)';
      context.lineWidth = 1.5;
      for (let i = 0; i < 6; i += 1) {
        const rx = wx + 20 + i * 32;
        const ry = 170 + ((now / 30 + i * 47) % 130);
        context.beginPath();
        context.moveTo(rx, ry);
        context.lineTo(rx - 5, ry + 12);
        context.stroke();
      }
      context.strokeStyle = '#3d4a6b';
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(wx, 320);
      context.lineTo(wx, 180);
      context.quadraticCurveTo(wx + 105, 130, wx + 210, 180);
      context.lineTo(wx + 210, 320);
      context.closePath();
      context.stroke();
    }
    // The beam, when the lamp burns.
    if (flags.lampLit || state.won) {
      const angle = state.beamAngle;
      const cx = 640;
      const cy = 255;
      context.save();
      context.translate(cx, cy);
      context.rotate(angle);
      const beam = context.createLinearGradient(0, 0, 900, 0);
      beam.addColorStop(0, 'rgba(255, 215, 106, 0.55)');
      beam.addColorStop(1, 'rgba(255, 215, 106, 0)');
      context.fillStyle = beam;
      context.beginPath();
      context.moveTo(0, -14);
      context.lineTo(900, -150);
      context.lineTo(900, 150);
      context.lineTo(0, 14);
      context.closePath();
      context.fill();
      context.restore();
    }
    // Pedestal and lamp.
    context.fillStyle = '#8a6a42';
    context.fillRect(600, 470, 80, 30);
    context.fillStyle = '#6d4c2f';
    context.fillRect(616, 400, 48, 70);
    context.fillStyle = '#3a2c08';
    context.beginPath();
    context.ellipse(640, 500, 70, 12, 0, 0, Math.PI * 2);
    context.fill();
    // Oil reservoir and wick.
    context.fillStyle = flags.lampFilled || flags.lampLit ? '#7a5c14' : '#4a4030';
    context.fillRect(596, 372, 88, 34);
    context.fillStyle = '#2c3242';
    context.fillRect(634, 358, 12, 16);
    if (flags.lampLit) {
      const flicker = 1 + 0.15 * Math.sin(now / 90) + 0.08 * Math.sin(now / 47);
      const glow = context.createRadialGradient(640, 350, 4, 640, 350, 120);
      glow.addColorStop(0, 'rgba(255, 215, 106, 0.75)');
      glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
      context.fillStyle = glow;
      context.fillRect(520, 230, 240, 240);
      context.fillStyle = PALETTE.lampHot;
      context.beginPath();
      context.moveTo(640, 326 - 14 * flicker);
      context.quadraticCurveTo(654, 348, 640, 358);
      context.quadraticCurveTo(626, 348, 640, 326 - 14 * flicker);
      context.fill();
      context.fillStyle = '#ff9d2e';
      context.beginPath();
      context.moveTo(640, 338 - 8 * flicker);
      context.quadraticCurveTo(649, 352, 640, 358);
      context.quadraticCurveTo(631, 352, 640, 338 - 8 * flicker);
      context.fill();
    }
    // Fresnel lens: concentric prisms over the lamp.
    const lensDirty = !flags.lensClean;
    context.save();
    context.beginPath();
    context.ellipse(640, 255, 100, 105, 0, 0, Math.PI * 2);
    context.clip();
    const lensGrad = context.createRadialGradient(640, 255, 10, 640, 255, 105);
    lensGrad.addColorStop(0, 'rgba(220, 235, 255, 0.35)');
    lensGrad.addColorStop(1, 'rgba(140, 170, 220, 0.25)');
    context.fillStyle = lensGrad;
    context.fillRect(540, 150, 200, 210);
    context.strokeStyle = 'rgba(230, 240, 255, 0.55)';
    context.lineWidth = 2;
    for (let r = 20; r <= 100; r += 16) {
      context.beginPath();
      context.ellipse(640, 255, r, r * 1.05, 0, 0, Math.PI * 2);
      context.stroke();
    }
    for (let a = 0; a < 12; a += 1) {
      const angle = (a / 12) * Math.PI * 2;
      context.beginPath();
      context.moveTo(640, 255);
      context.lineTo(640 + Math.cos(angle) * 100, 255 + Math.sin(angle) * 105);
      context.stroke();
    }
    if (lensDirty) {
      context.fillStyle = 'rgba(90, 70, 40, 0.55)';
      context.fillRect(540, 150, 200, 210);
      context.strokeStyle = 'rgba(60, 45, 25, 0.7)';
      context.lineWidth = 3;
      for (let i = 0; i < 5; i += 1) {
        context.beginPath();
        context.moveTo(560 + i * 32, 160);
        context.lineTo(580 + i * 30, 350);
        context.stroke();
      }
    } else {
      context.fillStyle = 'rgba(255, 255, 255, 0.8)';
      for (const [sx, sy] of [[600, 190], [680, 300], [620, 320]]) {
        context.beginPath();
        context.arc(sx, sy, 4, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.restore();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 5;
    context.beginPath();
    context.ellipse(640, 255, 100, 105, 0, 0, Math.PI * 2);
    context.stroke();
    // Signal lever.
    context.fillStyle = '#2c3242';
    context.fillRect(1000, 360, 90, 130);
    context.fillStyle = flags.lampLit && flags.lensClean ? PALETTE.check : '#5a2e2e';
    context.beginPath();
    context.arc(1045, 386, 10, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 8;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(1045, 400);
    context.lineTo(1045 - (state.won ? 26 : 0), 400 - (state.won ? 0 : 44));
    if (!state.won) context.lineTo(1045, 356);
    context.stroke();
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(1045, state.won ? 400 : 356, 9, 0, Math.PI * 2);
    context.fill();
    text('SIGNAL', 1045, 474, 15, PALETTE.muted, 'center');
  }

  // ---- chrome ----

  function drawTopBar(state, objectives, best) {
    context.fillStyle = '#10162a';
    context.fillRect(0, 0, FIELD.width, HUD.barHeight);
    context.fillStyle = '#2a3454';
    context.fillRect(0, HUD.barHeight - 2, FIELD.width, 2);
    const done = objectives.filter((o) => o.done).length;
    const next = objectives.find((o) => !o.done);
    text(`Objectives ${done}/${objectives.length}`, 24, 22, 19, PALETTE.accent, 'left');
    text(next ? `— ${next.label}` : '— all done', 170, 22, 19, PALETTE.text, 'left');
    text(`Score ${state.score}`, 640, 22, 19, PALETTE.text, 'center');
    text(`Best ${best}`, 800, 22, 19, PALETTE.muted, 'center');
    context.fillStyle = '#2a3454';
    roundRect(HINT_BUTTON.x, HINT_BUTTON.y, HINT_BUTTON.w, HINT_BUTTON.h, 8);
    context.fill();
    context.strokeStyle = PALETTE.accent;
    context.lineWidth = 1.5;
    context.stroke();
    text('Hint  ?  — ask Mara', HINT_BUTTON.x + HINT_BUTTON.w / 2, HINT_BUTTON.y + 25, 17, PALETTE.text, 'center');
  }

  function drawDialogue(state) {
    context.fillStyle = PALETTE.dialogueBg;
    roundRect(24, HUD.dialogueTop, FIELD.width - 48, HUD.dialogueHeight, 10);
    context.fill();
    context.strokeStyle = PALETTE.dialogueBorder;
    context.lineWidth = 1.5;
    context.stroke();
    const lines = wrapLines(state.dialogue, DIALOGUE_MAX_WIDTH, 21, true);
    const shown = lines.slice(0, 2);
    shown.forEach((line, i) => text(line, 44, HUD.dialogueTop + 28 + i * 26, 21, PALETTE.text, 'left', true));
  }

  function drawItemIcon(item, cx, cy) {
    context.save();
    context.translate(cx, cy);
    if (item === ITEM_KEY) {
      context.strokeStyle = PALETTE.brass;
      context.lineWidth = 6;
      context.lineCap = 'round';
      context.beginPath();
      context.arc(-8, -8, 9, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(20, 20);
      context.stroke();
      context.beginPath();
      context.moveTo(20, 20);
      context.lineTo(12, 20);
      context.moveTo(16, 16);
      context.lineTo(10, 16);
      context.stroke();
    } else if (item === ITEM_OIL) {
      context.fillStyle = '#a33327';
      context.fillRect(-14, -8, 28, 22);
      context.fillStyle = PALETTE.brass;
      context.fillRect(-14, -16, 10, 8);
      context.beginPath();
      context.moveTo(14, -8);
      context.lineTo(22, -18);
      context.lineTo(22, -4);
      context.closePath();
      context.fill();
    } else if (item === ITEM_FLINT) {
      context.fillStyle = '#9aa2b0';
      context.beginPath();
      context.moveTo(-16, 8);
      context.lineTo(-2, -12);
      context.lineTo(8, 10);
      context.lineTo(-6, 12);
      context.closePath();
      context.fill();
      context.strokeStyle = PALETTE.brass;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(6, -14);
      context.lineTo(20, 12);
      context.stroke();
    } else if (item === ITEM_CLOTH) {
      context.fillStyle = '#f2ede2';
      context.beginPath();
      context.moveTo(-16, -10);
      context.lineTo(16, -10);
      context.lineTo(12, 12);
      context.lineTo(-12, 12);
      context.closePath();
      context.fill();
      context.strokeStyle = '#c9c2b2';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(-12, 0);
      context.lineTo(12, 0);
      context.stroke();
    }
    context.restore();
  }

  function drawInventory(state) {
    context.fillStyle = PALETTE.inventoryBg;
    context.fillRect(0, HUD.inventoryTop, FIELD.width, HUD.inventoryHeight);
    context.fillStyle = '#2a3454';
    context.fillRect(0, HUD.inventoryTop, FIELD.width, 2);
    text('Inventory', 24, HUD.inventoryTop + 52, 19, PALETTE.muted, 'left');
    const hover = getHover();
    for (let index = 0; index < 4; index += 1) {
      const slot = inventorySlot(index);
      const item = state.inventory[index];
      const selected = item && state.selected === item;
      const hovered = hover.kind === 'inventory' && hover.index === index;
      context.fillStyle = selected ? '#3a2f14' : PALETTE.inventorySlot;
      roundRect(slot.x, slot.y, slot.w, slot.h, 8);
      context.fill();
      context.strokeStyle = selected ? PALETTE.inventorySlotSel : hovered ? PALETTE.hotspot : '#2a3454';
      context.lineWidth = selected ? 3 : 1.5;
      context.stroke();
      if (item) {
        drawItemIcon(item, slot.x + slot.w / 2, slot.y + slot.h / 2 - 6);
        text(ITEMS[item].name, slot.x + slot.w / 2, slot.y + slot.h - 6, 13, PALETTE.text, 'center');
      }
    }
    if (state.selected) {
      text(`Using: ${ITEMS[state.selected].name} — click where to use it (Esc to put away)`, FIELD.width - 24, HUD.inventoryTop + 52, 16, PALETTE.accent, 'right');
    } else {
      text('Click an item, then click where to use it', FIELD.width - 24, HUD.inventoryTop + 52, 16, PALETTE.muted, 'right');
    }
  }

  function drawHotspots(state, now) {
    const scene = SCENES[state.scene];
    const hover = getHover();
    for (const hotspot of scene.hotspots) {
      drawHotspotMarker(hotspot, now, hover.kind === 'hotspot' && hover.id === hotspot.id);
    }
    const maraHover = hover.kind === 'mara';
    if (maraHover) {
      const scene2 = SCENES[state.scene];
      context.font = font(18, false);
      const label = 'Mara — ask for a hint';
      const width = context.measureText(label).width + 24;
      const lx = Math.max(8, Math.min(FIELD.width - width - 8, scene2.mara.x - width / 2));
      context.fillStyle = 'rgba(10, 14, 26, 0.92)';
      roundRect(lx, scene2.mara.y - MARA_BOX.h - 30, width, 28, 8);
      context.fill();
      context.strokeStyle = PALETTE.accent;
      context.lineWidth = 1.5;
      context.stroke();
      text(label, lx + width / 2, scene2.mara.y - MARA_BOX.h - 10, 18, PALETTE.text, 'center');
    }
  }

  function drawPanel(title, lines, prompt, button, buttonLabel, subtitle) {
    const width = 640;
    const height = 200 + lines.length * 32 + (subtitle ? 36 : 0);
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelBorder;
    context.lineWidth = 2;
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 44, PALETTE.text, 'center', true);
    const linesTop = y + 122 + (subtitle ? 36 : 0);
    if (subtitle) text(subtitle, FIELD.width / 2, y + 112, 28, PALETTE.accent, 'center', true);
    lines.forEach((line, i) => text(line, FIELD.width / 2, linesTop + i * 32, 20, PALETTE.muted, 'center'));
    if (button) {
      context.fillStyle = PALETTE.accent;
      roundRect(button.x, button.y, button.w, button.h, 10);
      context.fill();
      text(buttonLabel, button.x + button.w / 2, button.y + 40, 24, '#1a120a', 'center');
    } else if (prompt) {
      text(prompt, FIELD.width / 2, y + height - 36, 22, PALETTE.accent, 'center');
    }
  }

  function drawTitle(world, best, now) {
    drawCliff(world.state, world.flags, now);
    context.fillStyle = 'rgba(10, 14, 26, 0.55)';
    context.fillRect(0, HUD.barHeight, FIELD.width, HUD.dialogueTop - HUD.barHeight);
    const lines = [...TITLE.lines, '', `Best score ${best}`];
    drawPanel(TITLE.name, lines, null, START_BUTTON, TITLE.prompt, TITLE.place);
  }

  function drawWin(world, best, now) {
    const state = world.state;
    // Dawn breaks over the lamp room.
    drawLampRoom(state, world.flags, now);
    const dawn = context.createLinearGradient(0, HUD.barHeight, 0, HUD.dialogueTop);
    dawn.addColorStop(0, 'rgba(255, 190, 110, 0.22)');
    dawn.addColorStop(1, 'rgba(255, 190, 110, 0)');
    context.fillStyle = dawn;
    context.fillRect(0, HUD.barHeight, FIELD.width, HUD.dialogueTop - HUD.barHeight);
    const minutes = Math.floor(state.elapsed / 60);
    const seconds = Math.floor(state.elapsed % 60).toString().padStart(2, '0');
    const short = { takeKey: 'Key', takeOil: 'Oil', unlockDoor: 'Door', takeFlint: 'Flint', takeCloth: 'Cloth', readLogbook: 'Logbook', cleanLens: 'Lens', fillLamp: 'Fill', lightLamp: 'Light', signalBoat: 'Signal' };
    const breakdownText = Object.entries(state.scored).map(([key, s]) => `${short[key] || key} +${s.points}`).join('  ·  ');
    const breakdown = wrapLines(breakdownText, 560, 20, false);
    const lines = [...WIN_LINES, '', ...breakdown, '', `Score ${state.score}  ·  Best ${Math.max(best, state.score)}  ·  Time ${minutes}:${seconds}`];
    drawPanel('The Boat Is Home!', lines, null, AGAIN_BUTTON, 'Play again');
  }

  /** Paint one frame: the scene, the chrome, then the panel for the screen. */
  function draw(world, screen, best, now) {
    const state = world.state;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(world, best, now);
      return;
    }
    if (screen === SCREEN_WIN) {
      drawWin(world, best, now);
      return;
    }
    if (state.scene === SCENE_CLIFF) drawCliff(state, world.flags, now);
    else if (state.scene === SCENE_ROOM) drawRoom(state, world.flags, now);
    else drawLampRoom(state, world.flags, now);
    const scene = SCENES[state.scene];
    drawMara(scene.mara.x, scene.mara.y, now);
    drawHotspots(state, now);
    drawTopBar(state, world.objectives(), best);
    drawDialogue(state);
    drawInventory(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
