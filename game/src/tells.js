// ANSWER THE TELL — the one tactical system every ordinary encounter runs on.
// A foe always telegraphs its next move one turn ahead (its TELL: kind, marked
// tiles, damage). The player answers from a priced menu: every answer costs
// Breath, hit points, ground or progress, and the menu prints the predicted
// outcome before you commit. Gear found in the pass reprices the answers.
// The right answer leaves the foe EXPOSED (double damage, loses its next tell);
// ignoring a tell means taking it in full. No hidden dice in combat.

export const TELLS = {
  RAM:   { verb:'RAM',   blurb:'charges down the red line' },
  LUNGE: { verb:'LUNGE', blurb:'lunges at the red tiles around it' },
  CALL:  { verb:'CALL',  blurb:'calls the storm: every foe +2 dmg until it dies' },
  CHILL: { verb:'CHILL', blurb:'freezes the red ring: damage and -2 Breath' },
  DIVE:  { verb:'DIVE',  blurb:'dives at your tile' },
  GUARD: { verb:'GUARD', blurb:'guards: strikes deal half, it recovers 2 HP' },
};

export const FOE_KINDS = {
  goat:   { glyph:'g', name:'Ridge Goat',   hp:10, dmg:6, cycle:['RAM','GUARD','RAM','LUNGE'] },
  lurker: { glyph:'l', name:'Scree Lurker', hp:12, dmg:5, cycle:['LUNGE','GUARD','LUNGE','RAM'] },
  raven:  { glyph:'r', name:'Wind Raven',   hp:8,  dmg:4, cycle:['CALL','DIVE','CALL','DIVE'] },
  wraith: { glyph:'w', name:'Frost Wraith', hp:11, dmg:4, cycle:['CHILL','GUARD','CHILL','LUNGE'] },
  beast:  { glyph:'B', name:'Summit Beast', hp:24, dmg:7, cycle:['RAM','LUNGE','CALL','RAM','CHILL'] },
};

// Tiles a tell threatens, given foe and player positions.
export function tellTiles(foe, player) {
  const t = foe.tell; if (!t) return [];
  const out = [];
  if (t.kind === 'RAM') {
    const dx = Math.sign(player.x-foe.x), dy = Math.sign(player.y-foe.y);
    const sx = Math.abs(player.x-foe.x) >= Math.abs(player.y-foe.y) ? dx : 0;
    const sy = sx ? 0 : dy;
    for (let i=1;i<=4;i++) out.push({ x:foe.x+sx*i, y:foe.y+sy*i });
  } else if (t.kind === 'LUNGE') {
    for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++)
      if (dx||dy) out.push({ x:foe.x+dx, y:foe.y+dy });
  } else if (t.kind === 'CHILL') {
    for (let dy=-2;dy<=2;dy++) for (let dx=-2;dx<=2;dx++)
      if (Math.abs(dx)+Math.abs(dy) <= 2 && (dx||dy)) out.push({ x:foe.x+dx, y:foe.y+dy });
  } else if (t.kind === 'DIVE') {
    out.push({ x:player.x, y:player.y });
  }
  return out;
}
export const inTiles = (tiles,x,y) => tiles.some(t => t.x===x && t.y===y);

// The priced answers to the current tell. `ctx` = {player, foe, gear:Set,
// adjacent, inDanger}. Each answer: key, name, price text, predicted outcome,
// whether it is the perfect counter, and whether it can be paid right now.
export function pricedAnswers(ctx) {
  const { player, foe, gear, adjacent, inDanger } = ctx;
  const t = foe.tell, dmg = t ? t.dmg : 0;
  const strikeDmg = foe.exposed ? 8 : (t && t.kind==='GUARD' ? 2 : 4);
  const answers = [];
  answers.push({
    id:'strike', key:'1', name:'STRIKE',
    price:'1 Breath',
    outcome: adjacent
      ? `${strikeDmg} dmg${foe.exposed?' (EXPOSED x2)':''}` +
        (t && t.kind==='CALL' ? ', interrupts the CALL' :
         inDanger ? `, you still take ${dmg}` : ', you take nothing')
      : 'step next to the foe first',
    perfect: !!(t && t.kind==='CALL' && adjacent),
    usable: adjacent && player.breath >= 1,
  });
  answers.push({
    id:'brace', key:'2', name:'BRACE',
    price: gear.has('cloak') ? 'free (Storm Cloak)' : '+1 Breath',
    outcome: !t ? 'steady yourself, +1 Breath'
      : t.kind==='LUNGE' ? `take ${Math.ceil(dmg/2)}, foe EXPOSED`
      : t.kind==='CHILL' ? 'take 0, keep your Breath, foe EXPOSED'
      : t.kind==='RAM' || t.kind==='DIVE' ? `take ${Math.ceil(dmg/2)}, hold your ground`
      : 'take nothing, +1 Breath',
    perfect: !!(t && (t.kind==='LUNGE' || t.kind==='CHILL')),
    usable: true,
  });
  answers.push({
    id:'step', key:'3', name:'STEP ASIDE',
    price: gear.has('crampons') ? '0 Breath (Crampons)' : '1 Breath',
    outcome: inDanger ? 'take 0, but lose ground and a turn of progress'
                      : 'take 0, reposition 2 tiles',
    perfect: !!(t && (t.kind==='RAM' || t.kind==='DIVE') && inDanger),
    usable: player.breath >= (gear.has('crampons') ? 0 : 1),
  });
  // the gear answer: what you carry changes what the menu offers
  if (gear.has('rope') && t && (t.kind==='RAM' || t.kind==='LUNGE')) {
    answers.push({ id:'trip', key:'4', name:'TRIP (Rope)', price:'1 Breath',
      outcome:'take 0, foe falls EXPOSED',
      perfect:true, usable: player.breath >= 1 });
  } else if (gear.has('bell') && t && t.kind==='CALL') {
    answers.push({ id:'ring', key:'4', name:'RING BELL', price:'0 Breath',
      outcome:'CALL silenced, every foe loses its tell',
      perfect:true, usable:true });
  } else {
    answers.push({ id:'gear', key:'4', name:'GEAR ANSWER', price:'—',
      outcome: t && t.kind==='CALL' ? 'the Hand Bell (Region 3) would silence this free'
        : t && (t.kind==='RAM'||t.kind==='LUNGE') ? 'the Rope (Region 4) would TRIP this foe'
        : 'gear you find adds answers here',
      perfect:false, usable:false });
  }
  answers.push({
    id:'breathe', key:'5', name:'BREATHE', price:'+2 Breath',
    outcome: inDanger ? `take the full ${dmg}` : 'recover Breath, foe keeps coming',
    perfect:false, usable:true,
  });
  return answers;
}
