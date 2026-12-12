// Keyboard turns: move/strike, shove, brace, throw, take, drop, use, wait, help, new seed.
import { tryMove, shove, brace, throwStone, interact, dropGear, useGear, waitTurn } from './combat.js';

const DIRS = { arrowup: [0, -1], w: [0, -1], k: [0, -1], arrowdown: [0, 1], s: [0, 1], j: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0], h: [-1, 0], arrowright: [1, 0], d: [1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1] }; // vi diagonals (u/b overridden below when not shoving)

export function bindKeys(state, redraw, newSeed) {
  let shoveArmed = false;
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'r') { newSeed(); return; }
    if (!state.started) { state.started = true; redraw(); return; }
    if (state.showHelp) { state.showHelp = false; redraw(); return; }
    if (k === '?') { state.showHelp = true; redraw(); return; }
    if (state.over) return;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (shoveArmed && DIRS[k]) { shoveArmed = false; shove(state, ...DIRS[k]); redraw(); return; }
    shoveArmed = false;
    if (k === 'f') { shoveArmed = true; state.log.push({ msg: 'Shove: press a direction — onto scree, thorns, water or a trap hurts most.', cls: 'good' }); }
    else if (k === 'b') brace(state);
    else if (k === 't') throwStone(state);
    else if (k === 'g') interact(state);
    else if (k === 'x') dropGear(state);
    else if (k === 'u') useGear(state);
    else if (DIRS[k]) tryMove(state, ...DIRS[k]);
    else if (k === '.' || k === ' ') waitTurn(state);
    else return;
    redraw();
  });
  // Mouse bonus: click a neighbouring cell to step/strike that way.
  document.getElementById('map').addEventListener('click', (e) => {
    const cells = [...document.getElementById('map').children];
    const i = cells.indexOf(e.target);
    if (i < 0 || !state.started || state.over) return;
    const dx = Math.sign((i % 34) - state.px), dy = Math.sign(Math.floor(i / 34) - state.py);
    if (dx || dy) { tryMove(state, dx, dy); redraw(); }
  });
}
