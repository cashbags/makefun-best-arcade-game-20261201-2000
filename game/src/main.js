// main.js — The game loop: fixed 1/60 s steps, render every frame.
// The world owns the rules, the renderer owns the pixels, input owns
// the keys. A staged screenshot (?shot=...) renders one frozen frame
// and stops, so the capture is the same every time. window.__world is
// exposed so a play-test can drive the game and read its state.

import { World } from './world.js';
import { Input } from './input.js';
import { drawWorld } from './render.js';
import { stageFromURL } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = new World(20261201);
const input = new Input(canvas);
window.__world = world;

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    world.update(STEP, input);
    input.endFrame();
    acc -= STEP;
  }
  drawWorld(ctx, world);
  requestAnimationFrame(frame);
}

if (stageFromURL(world)) {
  // Frozen staged frame for the screenshot: one render, no loop.
  drawWorld(ctx, world);
} else {
  requestAnimationFrame(frame);
}
