// Turn engine: keyboard moves, priced answers to tells, gear pickups,
// the quest, the changed return, death and the run's outcome. No DOM here,
// so the same engine is unit-tested in Node and rendered in the browser.
import { buildPass, changePass, regionAt, regionCenter, GEAR, GATE_NEEDS } from './pass.js';
import { FOE_KINDS, TELLS, tellTiles, inTiles, pricedAnswers } from './tells.js';
import { createRng } from './rng.js';

const FOES_BY_REGION = { 2:['goat'], 3:['goat','raven'], 4:['lurker'], 5:['wraith','goat'],
  6:['raven','lurker'], 7:['lurker','goat'], 8:['wraith','raven'], 9:['wraith'] };
const dist = (a,b) => Math.abs(a.x-b.x) + Math.abs(a.y-b.y);

export function createGame(seed) {
  const pass = buildPass(seed);
  const rng = createRng(seed ^ 0x9e3779b9);
  const player = { x:pass.start.x, y:pass.start.y, hp:24, maxHp:24, breath:3, maxBreath:5 };
  const gear = new Set();
  const foes = [];
  for (const [region, kinds] of Object.entries(FOES_BY_REGION)) {
    const c = regionCenter(Number(region));
    kinds.forEach((kind,i) => {
      const k = FOE_KINDS[kind];
      foes.push({ kind, glyph:k.glyph, name:k.name, hp:k.hp, maxHp:k.hp, dmg:k.dmg,
        x:c.x-3+i*5, y:c.y+2, cycle:k.cycle, step:rng.int(0,3), tell:null, exposed:false, alive:true });
    });
  }
  if (pass.quest.kind === 'beast') {
    const c = regionCenter(9), k = FOE_KINDS.beast;
    foes.push({ kind:'beast', glyph:'B', name:k.name, hp:k.hp, maxHp:k.hp, dmg:k.dmg,
      x:c.x+2, y:c.y, cycle:k.cycle, step:0, tell:null, exposed:false, alive:true });
  }
  const game = {
    seed, pass, player, gear, foes, turn:0, kills:0, answersUsed:{},
    questDone:false, over:null, log:[`Seed ${seed}. ${pass.quest.title}.`],
    banner:null, stormBonus:0,
  };
  const say = (m) => { game.log.push(m); if (game.log.length > 40) game.log.shift(); };
  game.say = say;

  const tileAt = (x,y) => pass.get(x,y);
  const foeAt = (x,y) => foes.find(f => f.alive && f.x===x && f.y===y);
  function blocked(x,y,who) {
    const ch = tileAt(x,y);
    if (ch==='#' || ch==='T' || ch==='A') return true;
    if (ch===' ' && !gear.has('rope')) return 'chasm';
    if (ch==='=' && !gear.has('crampons')) return 'ice';
    if (ch==='W' && !gear.has('cloak')) return 'wind';
    if (who==='foe' && (ch==='='||ch==='W'||ch===' '||ch==='~'||ch==='v')) return true;
    return false;
  }
  game.blocked = blocked;

  // nearest living foe that is telling (or about to) drives the answer menu
  function focusFoe() {
    const near = foes.filter(f => f.alive && dist(f,player) <= 6)
                     .sort((a,b) => dist(a,player)-dist(b,player));
    return near[0] || null;
  }
  game.focusFoe = focusFoe;
  game.answers = () => {
    const foe = focusFoe();
    if (!foe || (!foe.tell && !foe.exposed)) return { foe, answers:[] };
    const tiles = tellTiles(foe, player);
    return { foe, tiles, answers: pricedAnswers({
      player, foe, gear, adjacent: dist(foe,player) <= 1,
      inDanger: inTiles(tiles, player.x, player.y) }) };
  };

  function hurt(amount, why) {
    player.hp -= amount;
    say(`${why}: -${amount} HP (${Math.max(0,player.hp)}/${player.maxHp}).`);
    if (player.hp <= 0 && !game.over) endRun(false, why);
  }
  function endRun(won, why) {
    game.over = { won, why, turns:game.turn, kills:game.kills,
      region: regionAt(player.x,player.y), questDone: game.questDone };
    say(won ? 'You walk out of the pass alive. RUN COMPLETE.'
            : `Death ends the run in Region ${game.over.region}.`);
  }
  game.endRun = endRun;

  function completeQuest(how) {
    if (game.questDone) return;
    game.questDone = true;
    say(`${how} Quest done — now get home to X in Region 1.`);
    game.banner = changePass(pass);
    for (const f of foes) if (f.alive) f.dmg += 1; // storm-maddened
  }

  function pickup() {
    const ch = tileAt(player.x, player.y);
    for (const [id,g] of Object.entries(GEAR)) {
      if (ch === g.glyph && !gear.has(id)) {
        gear.add(id); pass.set(player.x,player.y,'.');
        say(`Gear: ${g.name} — ${g.gate}; ${g.answer}.`);
        return;
      }
    }
    if (pass.questSpot && player.x===pass.questSpot.x && player.y===pass.questSpot.y && !game.questDone) {
      pass.set(player.x,player.y,'.');
      completeQuest(pass.quest.kind==='relic' ? 'Relic recovered.' : 'Curse stone shattered.');
    }
    if (player.x===pass.exit.x && player.y===pass.exit.y) {
      if (game.questDone) endRun(true, 'quest complete, home again');
      else say('The exit home. The quest is not done — the mountain still calls.');
    }
    if (ch==='~' && !gear.has('cloak')) hurt(2, 'Meltwater flood');
  }

  // foes resolve the tell they showed last turn, then show the next one
  function foeTurn(answered) {
    for (const foe of foes) {
      if (!foe.alive || game.over) continue;
      const d = dist(foe, player);
      if (foe.tell && d <= 7) {
        const t = foe.tell, tiles = tellTiles(foe, player);
        const hit = inTiles(tiles, player.x, player.y);
        const wasAnswered = answered && answered.foe === foe;
        if (t.kind==='CALL') {
          if (!(wasAnswered && answered.id==='ring') && !(wasAnswered && answered.id==='strike')) {
            game.stormBonus = 2; say(`${foe.name} CALLS the storm: foes +2 dmg.`);
          }
        } else if (t.kind==='GUARD') {
          foe.hp = Math.min(foe.maxHp, foe.hp+2);
        } else if (hit && !(wasAnswered && (answered.id==='trip' || answered.id==='step'))) {
          let dmg = t.dmg + game.stormBonus;
          if (wasAnswered && answered.id==='brace')
            dmg = t.kind==='CHILL' ? 0 : Math.ceil(dmg/2);
          if (dmg > 0) hurt(dmg, `${foe.name} ${TELLS[t.kind].verb} lands`);
          if (t.kind==='CHILL' && !(wasAnswered && answered.id==='brace'))
            player.breath = Math.max(0, player.breath-2);
          if (t.kind==='RAM' && !(wasAnswered && answered.id==='brace')) {
            const dx = Math.sign(player.x-foe.x), dy = Math.sign(player.y-foe.y);
            if (!blocked(player.x+dx, player.y+dy)) { player.x+=dx; player.y+=dy; say('Knocked back a tile.'); }
          }
        } else if (hit) {
          say(`You answer the ${t.kind} — no damage.`);
        }
        foe.tell = null;
      }
      if (!foe.alive || game.over) continue;
      // EXPOSED lasts until struck: the foe loses this tell, not the opening
      if (foe.stunned) { foe.stunned = false; say(`${foe.name} is EXPOSED — strike now for double.`); continue; }
      if (d > 6) continue;                       // dormant until you are near
      if (d > 2 && foe.kind !== 'raven') {        // close the distance, then tell
        const dx = Math.sign(player.x-foe.x), dy = Math.sign(player.y-foe.y);
        const tries = Math.abs(player.x-foe.x) >= Math.abs(player.y-foe.y)
          ? [[dx,0],[0,dy]] : [[0,dy],[dx,0]];
        for (const [mx,my] of tries) {
          const nx=foe.x+mx, ny=foe.y+my;
          if (!blocked(nx,ny,'foe') && !foeAt(nx,ny) && !(nx===player.x&&ny===player.y)) {
            foe.x=nx; foe.y=ny; break;
          }
        }
      }
      const kind = foe.cycle[foe.step % foe.cycle.length]; foe.step++;
      foe.tell = { kind, dmg: foe.dmg };
    }
  }

  function afterPlayer(answered) {
    game.turn++;
    foeTurn(answered);
    if (!game.over) pickup();
  }

  game.move = (dx,dy) => {
    if (game.over) return false;
    const nx=player.x+dx, ny=player.y+dy;
    const foe = foeAt(nx,ny);
    if (foe) { say(`The ${foe.name} blocks you — answer its tell (keys 1-5).`); return false; }
    const b = blocked(nx,ny);
    if (b === true) { say('Rock and pine block the way.'); return false; }
    if (b) {
      const need = GEAR[GATE_NEEDS[b]];
      say(`${b.toUpperCase()} bars the road — needs ${need.name} (Region ${need.region}). Gear gates danger.`);
      return false;
    }
    player.x=nx; player.y=ny;
    afterPlayer(null);
    return true;
  };

  game.answer = (id) => {
    if (game.over) return false;
    const { foe, answers } = game.answers();
    const a = answers.find(x => x.id===id);
    if (!foe || !a || !a.usable) { if (a) say(`${a.name}: ${a.outcome}.`); return false; }
    game.answersUsed[id] = (game.answersUsed[id]||0)+1;
    if (id==='strike') {
      player.breath -= 1;
      const dmg = foe.exposed ? 8 : (foe.tell && foe.tell.kind==='GUARD' ? 2 : 4);
      foe.hp -= dmg; foe.exposed = false;
      say(`STRIKE: ${foe.name} -${dmg} HP (${Math.max(0,foe.hp)}/${foe.maxHp}).`);
      if (foe.hp <= 0) {
        foe.alive=false; foe.tell=null; game.kills++;
        say(`${foe.name} is driven off.`);
        if (foe.kind==='beast') completeQuest('Summit Beast driven out.');
        if (game.stormBonus && !foes.some(f=>f.alive&&f.kind==='raven')) game.stormBonus=0;
      }
    } else if (id==='brace') {
      player.breath = Math.min(player.maxBreath, player.breath+1);
      if (foe.tell && (foe.tell.kind==='LUNGE' || foe.tell.kind==='CHILL')) {
        foe.exposed = true; foe.stunned = true;
        say(`BRACE: the ${foe.tell.kind} breaks on you — ${foe.name} EXPOSED.`);
      } else say('BRACE: +1 Breath, hold your ground.');
    } else if (id==='step') {
      if (!gear.has('crampons')) player.breath -= 1;
      const tiles = tellTiles(foe, player);
      let moved = false;
      outer: for (let r=2;r>=1;r--)
        for (let dy=-r;dy<=r;dy++) for (let dx=-r;dx<=r;dx++) {
          const nx=player.x+dx, ny=player.y+dy;
          if (Math.abs(dx)+Math.abs(dy)!==r) continue;
          if (!blocked(nx,ny) && !foeAt(nx,ny) && !inTiles(tiles,nx,ny)) {
            player.x=nx; player.y=ny; moved=true; break outer;
          }
        }
      say(moved ? 'STEP ASIDE: out of the red, ground given up.' : 'STEP ASIDE: nowhere safe to step.');
    } else if (id==='trip') {
      player.breath -= 1; foe.exposed = true; foe.stunned = true;
      say(`TRIP: the rope takes ${foe.name} down — EXPOSED, its ${foe.tell.kind} wasted.`);
    } else if (id==='ring') {
      for (const f of foes) f.tell = null;
      game.stormBonus = 0;
      say('RING BELL: the CALL dies in the wind, every tell is lost.');
      game.turn++; pickup(); return true; // foes re-tell next turn via a move/answer
    } else if (id==='breathe') {
      player.breath = Math.min(player.maxBreath, player.breath+2);
      say('BREATHE: +2 Breath.');
    }
    afterPlayer({ foe, id });
    return true;
  };

  game.wait = () => { if (!game.over) { say('You wait a turn.'); afterPlayer(null); } };
  return game;
}
