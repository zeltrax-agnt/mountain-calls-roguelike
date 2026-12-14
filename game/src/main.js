// Boot: ?seed=N fixes the pass, ?shot=encounter|pass|return|end stages a
// screenshot scene and sets window.__shotReady. Otherwise keyboard turns.
import { createGame } from './state.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import * as passModule from './pass.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
let seed = Number.isInteger(seedParam) ? seedParam : 20261216;
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
let game = createGame(seed);
game.passModule = passModule;

function draw() {
  renderer.draw(game);
  const last = game.log[game.log.length-1];
  if (last) status.textContent = last;
}
const shot = params.get('shot');
if (shot) {
  stageShot(shot, game);
  let painted = 0;
  const paint = () => {
    draw(); painted++;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  draw();
  createInput((action) => {
    if (action.type === 'move') game.move(action.dx, action.dy);
    else if (action.type === 'wait') game.wait();
    else if (action.type === 'reseed') {
      seed = (seed * 1103515245 + 12345) >>> 0;
      game = createGame(seed); game.passModule = passModule;
    } else if (action.type === 'answer') {
      const { answers } = game.answers();
      const a = answers.find(x => x.key === action.key);
      if (a) game.answer(a.id);
    }
    draw();
  });
}
