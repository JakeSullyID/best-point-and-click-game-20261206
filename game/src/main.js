// Boot and the one loop: clicks act at once, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// three screens: title, play and win.
//
// ?shot=start|cliff|room|lamp|win stages that scene instead of running the
// loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createWorld, EVENT_SOLVE, EVENT_TAKE, EVENT_TRAVEL, EVENT_WIN } from './world.js';
import { createInput, inventorySlot } from './input.js';
import { SCENES } from './story.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const sound = createSound();
const input = createInput(canvas, handleAction);
const renderer = createRenderer(canvas, () => input.hover);
input.bind(world);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** Screen readers (and anyone watching the page's text) hear the dialogue. */
function announce(message) {
  status.textContent = message;
}

function handleAction(action) {
  const state = world.state;
  if (action.kind === 'start') {
    world.start();
    sound.click();
    announce(state.dialogue);
    return;
  }
  if (action.kind === 'again') {
    world.reset();
    world.start();
    sound.click();
    announce(state.dialogue);
    return;
  }
  if (action.kind === 'hint' || action.kind === 'mara') {
    world.askMara();
    sound.click();
    announce(state.dialogue);
    return;
  }
  if (action.kind === 'inventory') {
    world.clickInventory(action.index);
    sound.click();
    announce(state.dialogue);
    return;
  }
  if (action.kind === 'hotspot') {
    const events = world.clickHotspot(action.id, state.selected);
    if (events & EVENT_WIN) {
      sound.win();
      if (state.score > best) {
        best = state.score;
        saveBest(best);
      }
    } else if (events & EVENT_SOLVE) sound.solve();
    else if (events & EVENT_TAKE) sound.take();
    else if (events & EVENT_TRAVEL) sound.travel();
    else sound.click();
    announce(state.dialogue);
  }
}

let best = readBest();

function currentScreen() {
  if (!world.state.started) return SCREEN_TITLE;
  if (world.state.won) return SCREEN_WIN;
  return SCREEN_PLAY;
}

function runShot(name) {
  const staged = stageShot(name, world);
  best = Math.max(best, staged.best);
  input.setHover(staged.hover);
  let painted = 0;
  function paint() {
    renderer.draw(world, staged.screen, best, 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(world, currentScreen(), best, now);
  }

  document.addEventListener('keydown', (event) => {
    input.key(event, world);
  });
  announce('The Last Light of Tanjung Bay. Click to begin.');
  requestAnimationFrame(frame);
}

// What a play-test drives: the world, the input mapping, and the screen.
window.__game = {
  world,
  input,
  get screen() { return currentScreen(); },
  get best() { return best; },
  hotspots() { return SCENES[world.state.scene].hotspots.map((h) => ({ id: h.id, label: h.label, cx: h.x + h.w / 2, cy: h.y + h.h / 2 })); },
  mara() { const m = SCENES[world.state.scene].mara; return { x: m.x, y: m.y }; },
  slot(index) { const s = inventorySlot(index); return { cx: s.x + s.w / 2, cy: s.y + s.h / 2 }; },
};

if (shot) runShot(shot);
else runGame();
