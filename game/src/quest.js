// Quest logic: one quest per seed, its true clue, and the changed pass on the way back.
import { QUESTS, GEAR, REGION_NAMES } from './catalog.js';
import { key, makeFoe } from './world.js';

export function pickQuest(rng) {
  const kind = rng.pick(Object.keys(QUESTS));
  const base = QUESTS[kind];
  const target = kind === 'relic' ? 8 : 7;
  return { kind, target, ...base, done: false, clueRead: false };
}

export function clueText(quest) {
  const gear = GEAR[quest.guardianGear].name;
  if (quest.kind === 'relic')
    return `Carved true: "The Relic waits in ${REGION_NAMES[quest.target]}. Its wraith fears ${gear}-light — carry a ${gear}. The storm wakes when you lift it."`;
  if (quest.kind === 'curse')
    return `Carved true: "The curse ward in ${REGION_NAMES[quest.target]} breaks to ${gear}. Without it the ward will not open. The pass floods behind you."`;
  return `Carved true: "The Great Beast dens in ${REGION_NAMES[quest.target]}. A ${gear} holds it; a spear finishes it. Wardens hunt whoever drives it out."`;
}

export function objectiveHint(quest) {
  if (quest.done) return 'Objective done — GET BACK DOWN to Pine Hollow (region 1) alive. The pass has changed.';
  return quest.verb;
}

// After the objective: storm + avalanche + flood + scent-hunting wardens. Visible on map and log.
export function changeThePass(state) {
  const { regions, rng } = state;
  const notes = [];
  regions.forEach((region, idx) => {
    region.changed = true;
    // Avalanche: fresh rock and scree choke the old trail.
    for (let i = 0; i < 14; i++) {
      const x = rng.range(3, 30), y = rng.range(2, 17);
      if (region.tiles[key(x, y)] === 'path') region.tiles[key(x, y)] = rng.chance(0.5) ? 'rock' : 'scree';
    }
    // Flood and storm-dark spread over low ground.
    for (let i = 0; i < 10; i++) {
      const x = rng.range(2, 31), y = rng.range(2, 17);
      const t = region.tiles[key(x, y)];
      if (t === 'grass' || t === 'path') region.tiles[key(x, y)] = idx % 2 ? 'water' : 'dark';
    }
    // Wardens pick up your scent in every region below the summit.
    if (idx < 8) region.foes.push(makeFoe('warden', 28, 5));
  });
  notes.push('STORM! The pass changes behind you: avalanches choke the trail, floodwater and storm-dark spread, and storm wardens hunt your scent.');
  notes.push('Return route is NOT the route you climbed. Watch the map: ~ flood, purple storm-dark, ^ fresh avalanche rock, K wardens.');
  return notes;
}
