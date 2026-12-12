// Static content: the nine regions, the gear that gates their dangers,
// the beasts that live there, and the three quests a seed can deal.

export const W = 46;
export const H = 23;

// 3x3 pass map. Region 1 is the footpath gate (home), 9 the summit maw.
export const REGIONS = [
  null,
  { n: 1, name: 'Footpath Gate', theme: 'gate', danger: 'none — the way home', gate: null },
  { n: 2, name: 'Pine Hollow', theme: 'pine', danger: 'wolf packs in the trees', gate: null },
  { n: 3, name: 'Scree Shelf', theme: 'scree', danger: 'loose stone, charging goats', gate: null },
  { n: 4, name: 'Poison Marsh', theme: 'marsh', danger: 'poison gas over still water', gate: 'mask' },
  { n: 5, name: 'Howling Col', theme: 'col', danger: 'wind, stonebacks, thin ledges', gate: null },
  { n: 6, name: 'The Icefall', theme: 'ice', danger: 'black ice — you slide, then fall', gate: 'crampons' },
  { n: 7, name: 'Dark Gallery', theme: 'dark', danger: 'no light past the third step', gate: 'lantern' },
  { n: 8, name: 'Shrine Steps', theme: 'shrine', danger: 'a curse that bites the unready', gate: 'bell' },
  { n: 9, name: 'Summit Maw', theme: 'summit', danger: 'the beast, and the drop', gate: 'spear' },
];

// Grid neighbours on the 3x3 pass map.
export const NEIGHBOURS = {
  1: [2, 4], 2: [1, 3, 5], 3: [2, 6],
  4: [1, 5, 7], 5: [2, 4, 6, 8], 6: [3, 5, 9],
  7: [4, 8], 8: [5, 7, 9], 9: [6, 8],
};

// Gear is found before the danger it counters; the pack holds four, so
// carrying the answer to one region means leaving another answer behind.
export const GEAR = {
  lantern:  { glyph: 'L', name: 'storm lantern', counters: 'darkness (7 Dark Gallery)', region: 4 },
  crampons: { glyph: 'C', name: 'iron crampons', counters: 'black ice (6 Icefall)', region: 3 },
  mask:     { glyph: 'M', name: 'reed mask', counters: 'poison gas (4 Poison Marsh)', region: 2 },
  spear:    { glyph: 'S', name: 'silver spear', counters: 'the summit beast (9)', region: 5 },
  bell:     { glyph: 'B', name: 'prayer bell', counters: 'the shrine curse (8)', region: 7 },
  rope:     { glyph: 'R', name: 'climbing rope', counters: 'ledges & shoves (5, 9)', region: 2 },
  salt:     { glyph: 'P', name: 'salt pouch', counters: 'wardens on the way back', region: 8 },
  ember:    { glyph: 'E', name: 'ember flask', counters: 'wolves & cold — press U', region: 3 },
};
export const PACK_SIZE = 4;

export const BEASTS = {
  goat:     { glyph: 'g', name: 'scree goat', hp: 6, dmg: 3, style: 'charger',
              tell: 'paws the stone — CHARGE next turn', counter: 'brace (B) or step off its line' },
  wolf:     { glyph: 'w', name: 'pine wolf', hp: 5, dmg: 2, style: 'pack',
              tell: 'circles for your flank', counter: 'hold a choke point; fire scares it' },
  stoneback:{ glyph: 'k', name: 'stoneback', hp: 12, dmg: 4, style: 'armored',
              tell: 'shell shut — frontal hits glance off', counter: 'shove it (F) onto scree or a ledge' },
  spitter:  { glyph: 's', name: 'marsh spitter', hp: 4, dmg: 2, style: 'ranged',
              tell: 'throat swelling — spit in 2 turns', counter: 'break line of sight behind rock' },
  warden:   { glyph: 'W', name: 'pass warden', hp: 9, dmg: 4, style: 'hunter',
              tell: 'hunts your scent since the change', counter: 'salt (U) blinds it; braziers block it' },
  beast:    { glyph: 'Y', name: 'THE SUMMIT BEAST', hp: 20, dmg: 5, style: 'boss',
              tell: 'old, silver-scarred, and awake', counter: 'silver spear, braziers, the ledge' },
};

export const QUESTS = {
  relic: {
    title: 'RECOVER THE RELIC',
    goal: 'Take the Sun Relic ◆ from 9 Summit Maw, then get home to 1.',
    target: 9, item: 'relic',
  },
  curse: {
    title: 'BREAK THE CURSE',
    goal: 'Ring the prayer bell at the shrine in 8, then get home to 1.',
    target: 8, item: 'bell',
  },
  beast: {
    title: 'DRIVE OUT THE BEAST',
    goal: 'Kill or drive off the beast in 9 Summit Maw, then get home to 1.',
    target: 9, item: 'spear',
  },
};
