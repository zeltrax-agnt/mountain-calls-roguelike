// World generation: nine connected regions, gear, foes, hazards, clue and objective.
import { REGION_NAMES, BIOMES, GEAR_IDS, FOE_IDS } from './catalog.js';

export const W = 34, H = 20;
export const key = (x, y) => x + ',' + y;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

const BIOME_FILL = {
  pine: ['tree', 'tree', 'grass', 'rock'], scree: ['scree', 'rock', 'scree', 'grass'],
  ice: ['ice', 'snow', 'ice', 'rock'], thorn: ['thorn', 'tree', 'thorn', 'grass'],
  shrine: ['grass', 'rock', 'curse', 'tree'], flood: ['water', 'grass', 'water', 'rock'],
  ember: ['grass', 'tree', 'scree', 'rock'], col: ['snow', 'dark', 'scree', 'ice'],
  summit: ['snow', 'dark', 'curse', 'rock'],
};

export function makePass(rng, quest) {
  const regions = REGION_NAMES.map((name, i) => makeRegion(rng, name, i));
  placeGear(rng, regions, quest);
  placeFoes(rng, regions, quest);
  // The true clue sits early, where a careful climber reads it before the danger.
  const clueRegion = regions[1];
  clueRegion.tiles[key(6, 4)] = 'clue';
  clueRegion.clueAt = { x: 6, y: 4 };
  // Objective in the quest's target region.
  const target = regions[quest.target];
  target.tiles[key(28, 9)] = 'obj';
  target.objectiveAt = { x: 28, y: 9 };
  if (quest.kind === 'beast') target.foes.push(makeFoe('beast', 26, 9));
  else target.foes.push(makeFoe(quest.guardian, 26, 9));
  return regions;
}

function makeRegion(rng, name, idx) {
  const tiles = {};
  const fill = BIOME_FILL[BIOMES[idx]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) tiles[key(x, y)] = 'wall';
    else tiles[key(x, y)] = rng.chance(0.30) ? rng.pick(fill) : (rng.chance(0.5) ? 'path' : 'grass');
  }
  // Carve a winding safe-ish trail from west gate to east gate so the pass is always walkable;
  // danger ground still crowds the trail edges and shortcuts.
  let y = 10;
  for (let x = 1; x < W - 1; x++) {
    tiles[key(x, y)] = 'path';
    if (rng.chance(0.45)) y = Math.max(3, Math.min(H - 4, y + rng.range(-1, 1)));
    tiles[key(x, y)] = 'path';
    if (rng.chance(0.22)) tiles[key(x, y + 1)] = rng.pick(fill); // danger licking the trail
  }
  const exits = [];
  if (idx > 0) exits.push({ x: 1, y: 10, to: idx - 1, label: 'down' });
  if (idx < 8) exits.push({ x: W - 2, y: 10, to: idx + 1, label: 'up' });
  if (idx === 2) exits.push({ x: 17, y: 1, to: 5, label: 'shortcut' });
  if (idx === 5) exits.push({ x: 17, y: H - 2, to: 2, label: 'shortcut' });
  if (idx === 4) exits.push({ x: 17, y: 1, to: 7, label: 'shortcut' });
  if (idx === 7) exits.push({ x: 17, y: H - 2, to: 4, label: 'shortcut' });
  for (const e of exits) { tiles[key(e.x, e.y)] = 'exit'; tiles[key(e.x, e.y + 1)] = 'path'; tiles[key(e.x, e.y - 1)] = 'path'; }
  if (idx === 0) tiles[key(2, 10)] = 'home';
  if ([0, 3, 6].includes(idx)) tiles[key(4, 15)] = 'fire'; // campfire rest stops
  if ([4, 6, 8].includes(idx)) tiles[key(29, 4)] = 'shrine'; // shrines: pray for HP + a feat
  // Traps: loose scree that drops underfoot (shown, avoidable, shove foes onto them).
  const traps = [];
  for (let i = 0; i < 3; i++) { const tx = rng.range(5, 28), ty = rng.range(3, 16); tiles[key(tx, ty)] = 'trap'; traps.push({ x: tx, y: ty }); }
  return { idx, name, biome: BIOMES[idx], tiles, exits, foes: [], gear: [], traps, visited: idx === 0, changed: false };
}

function placeGear(rng, regions, quest) {
  const ids = rng.shuffle(GEAR_IDS);
  // The gear the clue names is always findable early — the clue must be true and usable.
  const rest = ids.filter((g) => g !== quest.guardianGear);
  const early = regions[1 + rng.int(2)];
  dropGear(early, quest.guardianGear, rng);
  rest.forEach((g, i) => dropGear(regions[i % 8], g, rng));
}
function dropGear(region, id, rng) {
  for (let tries = 0; tries < 60; tries++) {
    const x = rng.range(3, 30), y = rng.range(2, 17);
    if (region.tiles[key(x, y)] === 'path' && !region.gear.some((g) => g.x === x && g.y === y)) {
      region.gear.push({ id, x, y }); return;
    }
  }
  region.gear.push({ id, x: 5, y: 5 });
}

export function makeFoe(kind, x, y) {
  return { kind, x, y, hp: null, intent: 'STALK', timer: 0, stunned: 0, snared: 0, distracted: 0 };
}
function placeFoes(rng, regions, quest) {
  regions.forEach((region, idx) => {
    const count = idx === 0 ? 1 : 2 + Math.floor(idx / 2);
    for (let i = 0; i < count; i++) {
      const kind = rng.pick(FOE_IDS);
      for (let tries = 0; tries < 60; tries++) {
        const x = rng.range(8, 30), y = rng.range(2, 17);
        const t = region.tiles[key(x, y)];
        if ((t === 'path' || t === 'grass') && !region.foes.some((f) => f.x === x && f.y === y)) {
          region.foes.push(makeFoe(kind, x, y)); break;
        }
      }
    }
  });
}

export function tileAt(region, x, y) { return inBounds(x, y) ? region.tiles[key(x, y)] : 'wall'; }
export function isSolid(tile) { return tile === 'wall' || tile === 'tree' || tile === 'rock'; }
export function foeAt(region, x, y) { return region.foes.find((f) => f.x === x && f.y === y); }
export function exitAt(region, x, y) { return region.exits.find((e) => e.x === x && e.y === y); }
