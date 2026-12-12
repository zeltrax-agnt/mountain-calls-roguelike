// Deterministic screenshot scenes: real game state, staged mid-run for legibility.
import { log, completeObjective } from './combat.js';
import { makeFoe, key } from './world.js';
import { clueText } from './quest.js';
import { FOES } from './catalog.js';

function stageFoe(s, kind, x, y) {
  const foe = makeFoe(kind, x, y);
  foe.hp = FOES[kind].hp;
  s.regions[s.regionIdx].foes.push(foe);
  return foe;
}
function clearAround(s, cx, cy, r) {
  const region = s.regions[s.regionIdx];
  region.foes = region.foes.filter((f) => Math.max(Math.abs(f.x - cx), Math.abs(f.y - cy)) > r);
}

export function applyShot(s, shot) {
  if (!shot) return;
  s.started = true;
  s.quest.clueRead = true;
  s.clue = clueText(s.quest);
  if (shot === 'cover') {
    // Mid-climb in region 5: full pack, three telegraphing foes, clue + quest on screen.
    s.regionIdx = 4; s.px = 15; s.py = 10; s.hp = 13; s.stam = 5; s.turns = 87;
    s.pack = [s.quest.guardianGear, 'spear', 'parka', 'rope'].filter((v, i, a) => a.indexOf(v) === i);
    while (s.pack.length < 4) s.pack.push(['lantern', 'crampons', 'salt'][s.pack.length]);
    s.regions.forEach((r, i) => { r.visited = i <= 4; });
    clearAround(s, 15, 10, 8);
    stageFoe(s, 'goat', 18, 10); stageFoe(s, 'spitter', 12, 7); stageFoe(s, 'howler', 19, 13);
    const region = s.regions[4];
    region.gear.push({ id: 'bell', x: 13, y: 12 }, { id: 'snare', x: 17, y: 8 });
    region.tiles[key(16, 11)] = 'scree'; region.tiles[key(11, 9)] = 'thorn'; region.tiles[key(20, 10)] = 'trap';
    region.tiles[key(13, 14)] = 'fire'; // campfire in frame: rest is part of the climb
    s.feats = ['Read the true clue', 'Shoved a foe onto danger ground', 'Rested at a campfire'];
    s.outwitted = 6;
    log(s, 'Mad goat will CHARGE next turn — brace (B), step off the line, or shove it (F+dir) onto the scree.', 'warn');
    log(s, 'Spit toad telegraphs SPIT; howler will HOWL wolves in. One ordinary encounter, three real choices.', 'warn');
    log(s, 'Pack full (4/4): ward bell and snare on the ground — drop something (X) or leave them?', 'good');
  } else if (shot === 'gear') {
    // At a hard gear gate without the gear: the game says exactly what is needed.
    s.regionIdx = 5; s.px = 14; s.py = 10; s.hp = 15; s.stam = 6; s.turns = 112;
    s.pack = ['parka', 'lantern', 'spear'];
    s.regions.forEach((r, i) => { r.visited = i <= 5; });
    const region = s.regions[5];
    for (let y = 3; y < 17; y++) region.tiles[key(17, y)] = 'water';
    region.tiles[key(17, 10)] = 'water';
    region.gear.push({ id: 'rope', x: 11, y: 13 }, { id: 'crampons', x: 12, y: 7 });
    clearAround(s, 14, 10, 7);
    stageFoe(s, 'wolf', 19, 8); stageFoe(s, 'lurker', 20, 13);
    s.needMsg = 'FLOOD WATER ahead — you need Rope. Pack holds 3/4: choose what to carry.';
    s.feats = ['Read the true clue', 'Braced through a telegraphed hit'];
    s.outwitted = 8;
    log(s, 'STOPPED: flood water bars the way. You need Rope — and there it lies, behind you. Gear gates danger.', 'warn');
    log(s, 'Take the rope (G) and the flood is a road. Leave the crampons, or drop the spear? Pack holds 4.', 'good');
  } else if (shot === 'changed') {
    // The way back: objective done, storm-changed region, wardens hunting.
    s.regionIdx = 6; s.px = 16; s.py = 10; s.hp = 9; s.stam = 4; s.turns = 203;
    s.pack = [s.quest.guardianGear, 'rope', 'parka', 'ember'].filter((v, i, a) => a.indexOf(v) === i);
    while (s.pack.length < 4) s.pack.push('lantern');
    s.regions.forEach((r) => { r.visited = true; });
    completeObjective(s, 'Objective done — now GET BACK DOWN through the changed pass.');
    clearAround(s, 16, 10, 6);
    stageFoe(s, 'warden', 20, 8); stageFoe(s, 'warden', 12, 13); stageFoe(s, 'wolf', 19, 12);
    s.feats = ['Read the true clue', 'Quest objective done', 'Backtracked through the changed pass', 'Snared a foe'];
    s.outwitted = 14;
    log(s, 'STORM-CHANGED: avalanche rock, flood and storm-dark where the trail was. Wardens hunt your scent (HUNT).', 'warn');
    log(s, 'Return route is not the route you climbed. Rope crosses the flood; ember box lights the dark.', 'good');
  } else if (shot === 'end') {
    s.regionIdx = 0; s.px = 2; s.py = 10; s.hp = 7; s.turns = 248;
    s.pack = [s.quest.guardianGear, 'rope', 'parka', 'spear'].filter((v, i, a) => a.indexOf(v) === i);
    while (s.pack.length < 4) s.pack.push('lantern');
    s.regions.forEach((r) => { r.visited = true; r.changed = true; });
    s.quest.done = true; s.over = true; s.won = true;
    s.feats = ['Read the true clue', 'Shoved a foe onto danger ground', 'Quest objective done',
      'Backtracked through the changed pass', 'Braced through a telegraphed hit'];
    s.outwitted = 17; s.kills = 11;
    log(s, 'You are down. The mountain lets you go — this time.', 'good');
  }
}
