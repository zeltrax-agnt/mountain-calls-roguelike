// Keyboard turns: arrows/WASD move, 1-5 pay for an answer, . waits, R reseeds.
const MOVES = { ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0],
  w:[0,-1], s:[0,1], a:[-1,0], d:[1,0] };
const ANSWERS = { 1:'strike', 2:'brace', 3:'step', 4:null, 5:'breathe' }; // 4 = gear answer

export function createInput(onAction) {
  const handler = (ev) => {
    const k = ev.key;
    if (MOVES[k]) { ev.preventDefault(); onAction({ type:'move', dx:MOVES[k][0], dy:MOVES[k][1] }); }
    else if (k in ANSWERS) onAction({ type:'answer', key:k, id:ANSWERS[k] });
    else if (k === '.') onAction({ type:'wait' });
    else if (k === 'r' || k === 'R') onAction({ type:'reseed' });
  };
  window.addEventListener('keydown', handler);
  return { dispose: () => window.removeEventListener('keydown', handler) };
}
