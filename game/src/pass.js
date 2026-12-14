// The pass: nine connected regions in a snake (1 bottom-left .. 9 top-right),
// one seeded quest with a true clue, gear that gates the road, and a return
// journey that visibly changes the pass.
import { createRng } from './rng.js';

export const W = 45, H = 27, RW = 15, RH = 9;
// region number -> grid cell (col,row); snake order 1..9
export const REGION_CELL = [null,
  [0,2],[1,2],[2,2],[2,1],[1,1],[0,1],[0,0],[1,0],[2,0]];
export const REGION_NAMES = [null,
  'Trailhead','Pine Shelf','Goat Steps','Scree Bowl','Icefall',
  'Wind Gallery','Chasm Rim','Frozen Tarn','The Summit'];

export const GEAR = {
  crampons: { glyph:'/', name:'Crampons', region:2, gate:'cross ICE (=)',
    answer:'STEP ASIDE costs 0 Breath' },
  bell:     { glyph:'o', name:'Hand Bell', region:3, gate:'silences CALL',
    answer:'RING answers CALL for 0 Breath' },
  rope:     { glyph:'S', name:'Rope & Pitons', region:4, gate:'cross CHASM (gap)',
    answer:'TRIP answers RAM / LUNGE' },
  cloak:    { glyph:'^', name:'Storm Cloak', region:6, gate:'cross WIND ridge (W)',
    answer:'BRACE is free and you cannot be pushed' },
};
const QUESTS = [
  { kind:'relic', title:'RECOVER THE RELIC', target:'the Sun Relic (*)',
    verb:'Take the Sun Relic (*) in Region 9, then walk home to the exit (X) in Region 1.' },
  { kind:'curse', title:'BREAK THE CURSE', target:'the Curse Stone (&)',
    verb:'Shatter the Curse Stone (&) in Region 9, then walk home to the exit (X) in Region 1.' },
  { kind:'beast', title:'DRIVE OUT THE BEAST', target:'the Summit Beast (B)',
    verb:'Drive out the Summit Beast (B) in Region 9, then walk home to the exit (X) in Region 1.' },
];
// gate on the opening between region n and n+1
const GATES = { 4:'ice', 6:'chasm', 8:'wind' };
export const GATE_NEEDS = { ice:'crampons', chasm:'rope', wind:'cloak' };
export const GATE_GLYPH = { ice:'=', chasm:' ', wind:'W' };

export const regionAt = (x,y) => {
  const c = Math.min(2, Math.floor(x/RW)), r = Math.min(2, Math.floor(y/RH));
  return REGION_CELL.findIndex((cell,i) => i>0 && cell[0]===c && cell[1]===r);
};
export const regionCenter = (n) => {
  const [c,r] = REGION_CELL[n];
  return { x: c*RW + 7, y: r*RH + 4 };
};
const idx = (x,y) => y*W + x;

export function buildPass(seed) {
  const rng = createRng(seed);
  const quest = QUESTS[seed % 3];
  const tiles = new Array(W*H).fill('.');
  const set = (x,y,ch) => { if (x>=0&&y>=0&&x<W&&y<H) tiles[idx(x,y)] = ch; };
  const get = (x,y) => (x<0||y<0||x>=W||y>=H) ? '#' : tiles[idx(x,y)];

  // scatter: rock, pine, scree, snow — denser near the summit
  for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
    const n = regionAt(x,y), roll = rng.next();
    let ch = '.';
    if (roll < 0.10 + n*0.008) ch = '#';
    else if (roll < 0.20) ch = n >= 7 ? ',' : 'T';
    else if (roll < 0.30) ch = ':';
    set(x,y,ch);
  }
  // region walls on the 3x3 borders; only snake openings pierce them
  for (let y=0;y<H;y++) { set(RW-1,y,'#'); set(2*RW-1,y,'#'); }
  for (let x=0;x<W;x++) { set(x,RH-1,'#'); set(x,2*RH-1,'#'); }
  for (let x=0;x<W;x++) { set(x,0,'#'); set(x,H-1,'#'); }
  for (let y=0;y<H;y++) { set(0,y,'#'); set(W-1,y,'#'); }

  const openings = {}; // "a-b" -> {x,y,gate}
  const carve = (x0,y0,x1,y1) => { // L-shaped road, guaranteed connected
    let x=x0, y=y0;
    while (x!==x1) { if (get(x,y)==='#'||get(x,y)==='T') set(x,y,'.'); x += Math.sign(x1-x); }
    while (y!==y1) { if (get(x,y)==='#'||get(x,y)==='T') set(x,y,'.'); y += Math.sign(y1-y); }
    if (get(x,y)==='#'||get(x,y)==='T') set(x,y,'.');
  };
  for (let n=1;n<9;n++) {
    const a = regionCenter(n), b = regionCenter(n+1);
    const mx = Math.round((a.x+b.x)/2), my = Math.round((a.y+b.y)/2);
    carve(a.x,a.y,mx,my); carve(mx,my,b.x,b.y);
    // the opening sits on the shared border line
    let ox=mx, oy=my;
    if (a.y===b.y) { ox = a.x<b.x ? Math.max(a.x, Math.ceil((a.x+b.x)/2)-1) : Math.min(a.x, Math.floor((a.x+b.x)/2)+1); oy = a.y; }
    else { oy = a.y<b.y ? Math.max(a.y, Math.ceil((a.y+b.y)/2)-1) : Math.min(a.y, Math.floor((a.y+b.y)/2)+1); ox = a.x; }
    // snap onto the actual wall line
    if (a.y===b.y) ox = [RW-1,2*RW-1].reduce((p,c)=>Math.abs(c-mx)<Math.abs(p-mx)?c:p);
    else oy = [RH-1,2*RH-1].reduce((p,c)=>Math.abs(c-my)<Math.abs(p-my)?c:p);
    const gate = GATES[n] || null;
    set(ox,oy, gate ? GATE_GLYPH[gate] : '+');
    openings[`${n}-${n+1}`] = { x:ox, y:oy, gate };
    // keep the road either side of a gate clear of scatter
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])
      if (get(ox+dx,oy+dy)==='#' && !(ox+dx===RW-1||ox+dx===2*RW-1||oy+dy===RH-1||oy+dy===2*RH-1))
        set(ox+dx,oy+dy,'.');
  }
  // clearings at every region centre so labels, gear and foes read at a glance
  for (let n=1;n<=9;n++) {
    const c = regionCenter(n);
    for (let dy=-1;dy<=1;dy++) for (let dx=-2;dx<=2;dx++)
      if (!'#=+W'.includes(get(c.x+dx,c.y+dy))) set(c.x+dx,c.y+dy,'.');
  }
  const start = regionCenter(1); start.x -= 3;
  set(start.x,start.y,'X'); // exit home, region 1
  const gearSpots = {};
  for (const [id,g] of Object.entries(GEAR)) {
    const c = regionCenter(g.region);
    const spot = { x:c.x+3, y:c.y-1 };
    carve(c.x,c.y,spot.x,spot.y); set(spot.x,spot.y,g.glyph);
    gearSpots[id] = spot;
  }
  const summit = regionCenter(9);
  let questSpot = null;
  if (quest.kind !== 'beast') {
    questSpot = { x:summit.x+2, y:summit.y };
    set(questSpot.x,questSpot.y, quest.kind==='relic' ? '*' : '&');
  }
  const clue =
    `TRUE CLUE: ${quest.target} waits in Region 9. ` +
    `ICE bars Region 5 — Crampons lie in Region 2; the CHASM to Region 7 wants the Rope in Region 4; ` +
    `WIND guards Region 9 — take the Storm Cloak in Region 6.`;
  return { seed, quest, clue, tiles, openings, gearSpots, questSpot,
           start:{x:start.x+1,y:start.y}, exit:{x:start.x,y:start.y},
           changed:false, get, set };
}

// The way back is not the way up: avalanche seals the old road (7-8),
// a crack opens 8->5, meltwater floods 5->2. Returns the banner lines.
export function changePass(pass) {
  if (pass.changed) return [];
  pass.changed = true;
  const lines = [];
  const old = pass.openings['7-8'];
  if (old) { pass.set(old.x,old.y,'A'); lines.push('AVALANCHE seals the old road between Regions 7 and 8'); }
  // crack 8 -> 5 through the horizontal wall, flood 5 -> 2
  const c8 = regionCenter(8), c5 = regionCenter(5), c2 = regionCenter(2);
  pass.set(c8.x, RH-1, 'v'); lines.push('A CRACK (v) drops from Region 8 into Region 5');
  const clear = (x,y) => { if ('#T'.includes(pass.get(x,y))) pass.set(x,y,'.'); };
  for (let y=c8.y;y<=c5.y;y++) clear(c8.x,y); // approach, crack and landing
  pass.set(c8.x, RH-1, 'v');
  for (let x=Math.min(c5.x,c8.x);x<=Math.max(c5.x,c8.x);x++) clear(x,c5.y);
  pass.set(c5.x, 2*RH-1, '~'); lines.push('MELTWATER FLOOD (~) pours from Region 5 into Region 2 — 2 dmg, or free with the Storm Cloak');
  for (let y=c5.y;y<=c2.y;y++) clear(c5.x,y);
  pass.set(c5.x, 2*RH-1, '~');
  for (let x=c2.x;x<=c5.x;x++) clear(x,c2.y);
  lines.push('Storm-maddened foes hit +1 on the way home. Reach X in Region 1.');
  return lines;
}
