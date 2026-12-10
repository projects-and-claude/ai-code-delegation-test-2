// Entry point: wires the simulation, input, rendering and UI together
// and owns the game state machine (menu -> playing <-> paused -> over).

import { CONFIG } from './config.js';
import { World } from './world.js';
import { Input } from './input.js';
import { Effects } from './effects.js';
import { Renderer } from './renderer.js';
import { UI } from './ui.js';

const cfg = CONFIG;
const world = new World(cfg);
const input = new Input();
const fx = new Effects(cfg);
const ui = new UI(cfg);
const canvas = document.getElementById('game');
const stage = document.getElementById('stage');
const renderer = new Renderer(canvas, world, fx, cfg);

world.on((type, data) => fx.handle(type, data));
input.bindKeyboard();
input.bindTouchButtons();

let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'over'
let overlayShown = true;

const CONTROLS = `
  <p class="desktop-only"><kbd>←</kbd> <kbd>→</kbd> move · <kbd>↑</kbd>/<kbd>Space</kbd> jump · <kbd>Z</kbd> shoot · <kbd>P</kbd> pause</p>
  <p class="touch-only">Use the on-screen buttons to move, jump and shoot.</p>`;

function showMenu() {
  ui.showOverlay({
    title: 'Sprite Stack',
    body: `<p>Blocks rain down at random. Don't get squished!<br>
           Shoot straight up (range 3.5 cells) to wipe out whole pieces.<br>
           Clear full rows to score.</p>${CONTROLS}`,
    button: 'Play',
  });
}

function startGame() {
  world.reset();
  fx.reset();
  input.reset();
  mode = 'playing';
  overlayShown = false;
  ui.hideOverlay();
}

function setPaused(paused) {
  if (paused && mode === 'playing') {
    mode = 'paused';
    input.reset();
    ui.showOverlay({ title: 'Paused', body: CONTROLS, button: 'Resume' });
  } else if (!paused && mode === 'paused') {
    mode = 'playing';
    ui.hideOverlay();
  }
}

function showGameOver() {
  overlayShown = true;
  const record = ui.recordScore(world.score);
  const why = world.reason === 'squished' ? 'You got squished!' : 'The stack hit the ceiling!';
  ui.showOverlay({
    title: 'Game over',
    body: `<p>${why}</p>
           <p class="stats">Score <b>${world.score}</b> · Lines <b>${world.lines}</b> · Level <b>${world.level}</b></p>
           ${record ? '<p class="record">New best score!</p>' : ''}`,
    button: 'Play again',
  });
}

function primaryAction() {
  if (mode === 'menu' || mode === 'over') startGame();
  else if (mode === 'paused') setPaused(false);
}

ui.onPrimary(primaryAction);
ui.onPause(() => setPaused(mode === 'playing'));

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (!e.repeat) setPaused(mode === 'playing');
  } else if (e.code === 'Enter' && !e.repeat) {
    primaryAction();
  } else if (e.code === 'KeyR' && !e.repeat && mode === 'over') {
    startGame();
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });

function fit() {
  const pad = 8;
  renderer.resize(stage.clientWidth - pad * 2, stage.clientHeight - pad * 2);
}
new ResizeObserver(fit).observe(stage);
window.addEventListener('resize', fit);
fit();
showMenu();

// ---- main loop: fixed-step simulation, render every frame -----------------
let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(now - last, cfg.loop.maxFrameMs);
  last = now;

  if (mode === 'playing' || mode === 'over') {
    acc += dt;
    const snap = input.poll();
    const live = mode === 'playing' ? snap : {};
    while (acc >= cfg.loop.fixedStepMs) {
      world.update(cfg.loop.fixedStepMs, live);
      live.jumpPressed = false; // one-shot flags only count for the first tick
      live.firePressed = false;
      acc -= cfg.loop.fixedStepMs;
    }
    if (mode === 'playing' && world.status === 'over') mode = 'over';
    if (mode === 'over' && !overlayShown && world.deathAge >= cfg.ui.gameOverOverlayDelayMs) showGameOver();
    ui.updateHud(world);
  }

  fx.update(dt);
  renderer.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Handy for debugging in the console.
window.__game = { world, cfg };
