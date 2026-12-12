// Catalogues: the 12 gear, 10 foe kinds, 9 region names and danger rules.
export const REGION_NAMES = ['Pine Hollow', 'Scree Stair', 'Frozen Tarn', 'Thorn Gully', 'Bell Shrine',
  'Flooded Steps', 'Ember Camp', 'Howling Col', 'Summit Vault'];
export const BIOMES = ['pine', 'scree', 'ice', 'thorn', 'shrine', 'flood', 'ember', 'col', 'summit'];

export const GEAR = {
  parka:   { glyph: 'P', name: 'Parka',        counters: 'killing cold',      use: 'shrugs off cold and ice' },
  rope:    { glyph: 'R', name: 'Rope',         counters: 'flood water',       use: 'cross deep water safely' },
  lantern: { glyph: 'L', name: 'Lantern',      counters: 'pitch dark',        use: 'reveals dark ground and lurkers' },
  salt:    { glyph: 'S', name: 'Salt pouch',   counters: 'curse wards',       use: 'U: lay a salt line foes will not cross' },
  bell:    { glyph: '!', name: 'Ward bell',    counters: 'curse wards',       use: 'U: ring to stun curse-foes nearby' },
  spear:   { glyph: '/', name: 'Boar spear',   counters: 'charging beasts',   use: 'strike +2, stops charges cold' },
  snare:   { glyph: 'o', name: 'Snare coil',   counters: 'the great beast',   use: 'U: set a snare on your tile' },
  crampons:{ glyph: 'C', name: 'Crampons',     counters: 'ice and scree',     use: 'no slipping on ice or scree' },
  shears:  { glyph: 'X', name: 'Thorn shears', counters: 'thorn walls',       use: 'cut through thorns unhurt' },
  ember:   { glyph: 'E', name: 'Ember box',    counters: 'storm dark',        use: 'U: warm heal, light a camp anywhere' },
  mirror:  { glyph: 'M', name: 'Sun mirror',   counters: 'spitters',          use: 'spit and glare glance off you' },
  boots:   { glyph: 'b', name: 'Goat boots',   counters: 'avalanche rock',    use: 'sure feet on broken ground' },
};
export const GEAR_IDS = Object.keys(GEAR);

// Danger ground: tile -> gear that makes it safe, damage without it, hard gate or not.
export const DANGERS = {
  ice:    { gear: ['crampons', 'parka'], dmg: 1, label: 'black ice', hard: false },
  water:  { gear: ['rope'], dmg: 2, label: 'flood water', hard: true },
  thorn:  { gear: ['shears'], dmg: 2, label: 'thorn wall', hard: false },
  scree:  { gear: ['crampons', 'boots'], dmg: 1, label: 'loose scree', hard: false },
  dark:   { gear: ['lantern', 'ember'], dmg: 1, label: 'pitch dark', hard: true },
  curse:  { gear: ['salt', 'bell'], dmg: 3, label: 'curse ward', hard: true },
  snow:   { gear: ['parka'], dmg: 1, label: 'killing cold', hard: false },
};

export const FOES = {
  wolf:    { glyph: 'w', name: 'Pass wolf',    hp: 4, dmg: 2, intent: 'POUNCE',  counter: 'brace (B) or shove it onto scree' },
  goat:    { glyph: 'g', name: 'Mad goat',     hp: 5, dmg: 3, intent: 'CHARGE',  counter: 'step aside, brace, or spear it' },
  raven:   { glyph: 'r', name: 'Storm raven',  hp: 3, dmg: 1, intent: 'DIVE',    counter: 'throw a stone (T) to scatter it' },
  spitter: { glyph: 's', name: 'Spit toad',    hp: 4, dmg: 2, intent: 'SPIT',    counter: 'break line of sight or carry a mirror' },
  howler:  { glyph: 'h', name: 'Howler',       hp: 5, dmg: 1, intent: 'HOWL',    counter: 'kill it before it summons wolves' },
  wraith:  { glyph: 'W', name: 'Curse wraith', hp: 6, dmg: 3, intent: 'DRAIN',   counter: 'salt line (U) or ring the ward bell' },
  lurker:  { glyph: 'l', name: 'Dark lurker',  hp: 5, dmg: 3, intent: 'AMBUSH',  counter: 'lantern light shrinks its reach' },
  boar:    { glyph: 'B', name: 'Ridge boar',   hp: 7, dmg: 3, intent: 'CHARGE',  counter: 'shove it into thorns or water' },
  warden:  { glyph: 'K', name: 'Storm warden', hp: 8, dmg: 3, intent: 'HUNT',    counter: 'it tracks your scent — break away, use choke points' },
  beast:   { glyph: 'Y', name: 'Great Beast',  hp: 12, dmg: 4, intent: 'MAUL',    counter: 'snare it, then spear it while held' },
};
export const FOE_IDS = Object.keys(FOES).filter((id) => id !== 'beast' && id !== 'warden');

export const QUESTS = {
  relic: { title: 'RECOVER THE RELIC', verb: 'Take the Sun Relic (*) from the Summit Vault, then get back down alive.',
    guardianGear: 'lantern', guardian: 'wraith' },
  curse: { title: 'BREAK THE CURSE', verb: 'Reach the cursed shrine, break its ward, then get back down alive.',
    guardianGear: 'salt', guardian: 'wraith' },
  beast: { title: 'DRIVE OUT THE BEAST', verb: 'Drive the Great Beast from the Howling Col, then get back down alive.',
    guardianGear: 'snare', guardian: 'beast' },
};
