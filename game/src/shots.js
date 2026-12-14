// Screenshot scenes (?shot=encounter|pass|return|end). Each stages a real
// game state through the engine's own rules — gear granted as if picked up,
// a foe mid-tell, the return change triggered by completing the quest —
// then the normal renderer draws it. Nothing is composited or faked.
import { regionCenter } from './pass.js';

function grant(game, ids) { for (const id of ids) game.gear.add(id); }
function place(game, x, y) { game.player.x = x; game.player.y = y; }
function clearFoesExcept(game, keep) {
  for (const f of game.foes) if (f !== keep) { f.alive = false; f.tell = null; }
}

export function stageShot(name, game) {
  const c5 = regionCenter(5), c2 = regionCenter(2), c8 = regionCenter(8);
  if (name === 'pass') {
    grant(game, ['crampons','bell']);
    place(game, c2.x, c2.y);
    game.say('Crampons on: ICE (=) is open, STEP ASIDE is free.');
    game.say('Quest, clue and gear are on the panel — the map reads at a glance.');
    return;
  }
  if (name === 'return') {
    grant(game, ['crampons','bell','rope','cloak']);
    game.questDone = false;
    // completing the quest is what changes the pass
    game.player.hp = 17;
    const summit = regionCenter(9);
    place(game, summit.x, summit.y);
    if (game.pass.questSpot) {
      place(game, game.pass.questSpot.x, game.pass.questSpot.y);
      game.wait(); // pickup + changePass run inside the engine
    } else {
      const beast = game.foes.find(f => f.kind==='beast');
      if (beast) { beast.alive=false; game.kills++; }
      game.questDone = true;
      const { changePass } = game.passModule || {};
      if (changePass) game.banner = changePass(game.pass);
    }
    place(game, c8.x, c8.y);
    game.say('Quest done. The way back is not the way up.');
    return;
  }
  if (name === 'end') {
    grant(game, ['crampons','bell','rope','cloak']);
    game.questDone = true; game.turn = 214; game.kills = 6;
    game.answersUsed = { strike:9, brace:5, step:4, trip:3, ring:2, breathe:3 };
    place(game, game.pass.exit.x, game.pass.exit.y);
    game.endRun(true, 'quest complete, home again');
    return;
  }
  // encounter (the cover): an ordinary foe, mid-tell, priced answers open
  grant(game, ['crampons','rope']);
  const goat = game.foes.find(f => f.kind==='goat' && f.alive);
  clearFoesExcept(game, goat);
  place(game, c5.x, c5.y);
  goat.x = c5.x-1; goat.y = c5.y; goat.hp = 10; goat.exposed = false;
  goat.tell = { kind:'RAM', dmg:6 };
  game.player.breath = 3;
  game.say('The goat paws the scree. It is telling you exactly what happens next.');
}
