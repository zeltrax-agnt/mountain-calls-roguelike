// World generation: nine connected regions from one seed. Each region is a
// hand-themed ASCII map (cave, marsh, icefall...) with labelled exits to its
// neighbours on the 3x3 pass map, gear placed before the danger it counters,
// and one true clue inscription in Pine Hollow.

import { W, H, REGIONS, NEIGHBOURS, GEAR } from './data.js';
import { makeRng } from './rng.js';

export const key = (x, y) => x + ',' + y;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const SOLID = new Set(['#', 'T', 'o']); // '+' shrine steps are standable

const THEME_TILES = {
  gate:   { scatter: ['T', 'T', '#'], hazard: null, hazardP: 0 },
  pine:   { scatter: ['T', 'T', 'T', '#'], hazard: null, hazardP: 0 },
  scree:  { scatter: ['#', '#', '*'], hazard: '*', hazardP: 0.16 },
  marsh:  { scatter: ['T', '#'], hazard: '%', hazardP: 0.30 },
  col:    { scatter: ['#', '#', '*'], hazard: '!', hazardP: 0.07 },
  ice:    { scatter: ['#'], hazard: '~', hazardP: 0.42 },
  dark:   { scatter: ['#', '#', '#'], hazard: null, hazardP: 0 },
  shrine: { scatter: ['#', 'T'], hazard: '*', hazardP: 0.08 },
  summit: { scatter: ['#', '#'], hazard: '!', hazardP: 0.10 },
};

function exitSpot(rng, from, to) {
  const fc = (from - 1) % 3, fr = Math.floor((from - 1) / 3);
  const tc = (to - 1) % 3, tr = Math.floor((to - 1) / 3);
  if (tc > fc) return { x: W - 2, y: rng.int(4, H - 5), dir: 'east' };
  if (tc < fc) return { x: 1, y: rng.int(4, H - 5), dir: 'west' };
  if (tr > fr) return { x: rng.int(6, W - 7), y: H - 2, dir: 'south' };
  return { x: rng.int(6, W - 7), y: 1, dir: 'north' };
}

function carve(tiles, x0, y0, x1, y1, rng) {
  let x = x0, y = y0;
  let guard = 400;
  while ((x !== x1 || y !== y1) && guard-- > 0) {
    if (tiles[y][x] !== 'o') tiles[y][x] = '.';
    if (x !== x1 && (y === y1 || rng.chance(0.6))) x += Math.sign(x1 - x);
    else y += Math.sign(y1 - y);
  }
  tiles[y1][x1] = '.';
}

export function generateRegion(seed, n, quest) {
  const rng = makeRng(seed + ':region:' + n);
  const meta = REGIONS[n];
  const theme = THEME_TILES[meta.theme];
  const tiles = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) row.push('#');
      else if (theme.hazard && rng.chance(theme.hazardP)) row.push(theme.hazard);
      else if (rng.chance(0.13)) row.push(rng.pick(theme.scatter));
      else row.push('.');
    }
    tiles.push(row);
  }
  // Braziers: fire is a tactical tile (wolves and wardens will not cross it).
  const braziers = [];
  for (let i = 0; i < 2; i++) {
    const bx = rng.int(6, W - 7), by = rng.int(4, H - 5);
    tiles[by][bx] = 'o';
    braziers.push({ x: bx, y: by });
  }
  const exits = NEIGHBOURS[n].map((to) => ({ ...exitSpot(rng, n, to), to }));
  const cx = Math.floor(W / 2), cy = Math.floor(H / 2);
  for (const e of exits) carve(tiles, e.x, e.y, cx, cy, rng);
  for (const b of braziers) carve(tiles, b.x, b.y, cx, cy, rng);
  tiles[cy][cx] = '.';

  const free = (minD = 0) => {
    for (let tries = 0; tries < 300; tries++) {
      const x = rng.int(2, W - 3), y = rng.int(2, H - 3);
      if (tiles[y][x] !== '.') continue;
      if (Math.abs(x - cx) + Math.abs(y - cy) < minD) continue;
      if (exits.some((e) => Math.abs(e.x - x) + Math.abs(e.y - y) < 3)) continue;
      return { x, y };
    }
    return { x: cx, y: cy };
  };

  const items = [];
  for (const [id, g] of Object.entries(GEAR)) {
    if (g.region === n) items.push({ kind: 'gear', id, ...free(4) });
  }
  if (n === 1 || n === 5) items.push({ kind: 'ration', id: 'ration', ...free(3) });
  if (n === 2) items.push({ kind: 'clue', id: 'clue', ...free(5) });
  if (n === 8) {
    const s = free(6);
    tiles[s.y][s.x] = '+';
    items.push({ kind: 'shrine', id: 'shrine', x: s.x, y: s.y });
  }
  if (n === 9 && quest === 'relic') items.push({ kind: 'relic', id: 'relic', ...free(8) });
  if (n === 1) items.push({ kind: 'home', id: 'home', x: 3, y: cy });
  // Every placed thing must be walkable-to: carve from the centre to each
  // item (the shrine itself stays solid, with a carved path to its steps).
  for (const item of items) {
    carve(tiles, item.x, item.y, cx, cy, rng);
    if (item.kind === 'shrine') tiles[item.y][item.x] = '+';
  }

  const spawns = {
    1: [], 2: ['wolf', 'wolf'], 3: ['goat', 'goat'], 4: ['spitter', 'wolf'],
    5: ['stoneback', 'goat', 'wolf'], 6: ['goat', 'stoneback'],
    7: ['wolf', 'spitter'], 8: ['stoneback', 'spitter'], 9: ['wolf', 'goat'],
  }[n].map((type) => ({ type, ...free(9) }));
  if (n === 9) spawns.push({ type: 'beast', ...free(10) });

  return {
    n, meta, tiles, exits, items, spawns, braziers,
    explored: new Set(), visited: false, changed: false,
  };
}

export function questForSeed(seed) {
  const rng = makeRng(seed + ':quest');
  return rng.pick(['relic', 'curse', 'beast']);
}

export function clueText(quest) {
  if (quest === 'relic')
    return 'Carved deep: "The Sun Relic ◆ sleeps in 9 Summit Maw, past the Icefall (6). Black ice throws the barefoot — take iron crampons from 3 Scree Shelf. The beast guards it; silver (5) or the ledge will move it."';
  if (quest === 'curse')
    return 'Carved deep: "The curse sits on 8 Shrine Steps. Only the prayer bell, lost in 7 Dark Gallery, breaks it — and the Gallery eats the lanternless. The lantern lies in 4 Poison Marsh; wear the reed mask from 2."';
  return 'Carved deep: "The beast dens in 9 Summit Maw and shrugs off plain steel. The silver spear waits in 5 Howling Col. Braziers and the ledge are your friends; crampons (3) cross the Icefall (6)."';
}

export function tileAt(region, x, y) {
  if (!inBounds(x, y)) return '#';
  return region.tiles[y][x];
}

// The return journey: storm, avalanche, flood-freeze. Called once, when the
// quest is done. Blocks the 6<->9 ice bridge and the 4<->7 gallery mouth,
// opens a rope shortcut 9->8, freezes the marsh hard enough to walk, and
// turns scree to ice. Wardens are spawned by the caller.
export function changeThePass(regions) {
  const notes = [];
  for (const region of Object.values(regions)) {
    region.changed = true;
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const t = region.tiles[y][x];
        if (region.n === 4 && t === '%') region.tiles[y][x] = '~'; // marsh freezes: walkable, slippery
        if ((region.n === 3 || region.n === 5) && t === '*') region.tiles[y][x] = '~'; // scree ices over
        if (region.n === 2 && t === '.' && (x * 7 + y * 13) % 11 === 0) region.tiles[y][x] = '*'; // fallen pines, debris
      }
    }
  }
  const block = (n, to, why) => {
    const r = regions[n];
    const e = r.exits.find((ex) => ex.to === to);
    if (e) { e.blocked = why; r.tiles[e.y][e.x] = '#'; }
  };
  block(6, 9, 'avalanche'); block(9, 6, 'avalanche');
  block(4, 7, 'floodwater'); block(7, 4, 'floodwater');
  notes.push('Avalanche seals the Icefall bridge (6⇄9). Floodwater drowns the Gallery mouth (4⇄7).');
  notes.push('The marsh freezes hard — slippery, but no poison. Scree ices over. Wardens wake.');
  return notes;
}
