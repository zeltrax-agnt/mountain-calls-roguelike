// Keyboard: arrows / WASD / vi-keys move (and strike), F+direction shoves,
// B braces, T throws a stone, G takes, X drops, U uses gear, . waits.

const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], n: [1, 1], // diagonals that do not steal B (brace) or U (use)
};

export function bindKeys(game) {
  let shoveArmed = false;
  window.addEventListener('keydown', (ev) => {
    const k = ev.key;
    if (k === '?' || k === 'H') { game.toggleHelp(); return; }
    if (game.state.over) {
      if (k === 'r' || k === 'R') game.newRun();
      if (k === 'Enter') game.retry();
      return;
    }
    const dir = DIRS[k] || DIRS[k.toLowerCase()];
    if (dir && (k.startsWith('Arrow') || !ev.metaKey && !ev.ctrlKey)) {
      ev.preventDefault();
      if (shoveArmed) { shoveArmed = false; game.shoveDir(dir[0], dir[1]); }
      else game.move(dir[0], dir[1]);
      return;
    }
    switch (k.toLowerCase()) {
      case 'f': shoveArmed = true; game.note('Shove which way? (direction key) — scree * and ledges ! do the damage.'); break;
      case 'b': game.brace(); break;
      case 't': game.throwStone(); break;
      case 'g': case ',': game.take(); break;
      case 'x': game.drop(); break;
      case 'u': game.useGear(); break;
      case '.': case ' ': ev.preventDefault(); game.wait(); break;
      case 'r': game.newRun(); break;
    }
  });
}
