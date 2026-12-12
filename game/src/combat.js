// Combat: telegraphed intents and counters. Every beast announces what it
// will do next turn, and every announcement has an answer — brace a charge,
// shove a stoneback onto scree, break a spitter's line of sight, hold a
// choke against wolves, salt a warden. Bump-to-attack is the worst option
// on purpose; the choice is the game.

import { BEASTS } from './data.js';
import { tileAt, SOLID, key } from './world.js';

export function makeEnemy(type, x, y) {
  const b = BEASTS[type];
  return {
    type, x, y, hp: b.hp, maxHp: b.hp, dmg: b.dmg,
    intent: { kind: 'stalk', text: b.tell }, distracted: 0, slow: false, dead: false,
  };
}

export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function passable(region, x, y, enemies, ignore = null) {
  if (SOLID.has(tileAt(region, x, y))) return false;
  return !enemies.some((e) => !e.dead && e !== ignore && e.x === x && e.y === y);
}

function lineClear(region, a, b) {
  let x = a.x, y = a.y;
  while (x !== b.x || y !== b.y) {
    if (x !== b.x) x += Math.sign(b.x - x);
    else y += Math.sign(b.y - y);
    if ((x !== b.x || y !== b.y) && SOLID.has(tileAt(region, x, y))) return false;
  }
  return true;
}

// One BFS step toward the player, refusing fire (braziers) — so a lit
// brazier in a doorway is a real wall against wolves and wardens.
function stepToward(region, e, target, enemies) {
  const seen = new Map([[key(e.x, e.y), null]]);
  const queue = [{ x: e.x, y: e.y }];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === target.x && cur.y === target.y) {
      let node = cur, prev = seen.get(key(cur.x, cur.y));
      while (prev && !(prev.x === e.x && prev.y === e.y)) { node = prev; prev = seen.get(key(node.x, node.y)); }
      return node;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (seen.has(key(nx, ny))) continue;
      const isTarget = nx === target.x && ny === target.y;
      if (!isTarget && !passable(region, nx, ny, enemies, e)) continue;
      seen.set(key(nx, ny), cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

export function chooseIntent(state, e) {
  const p = state.player, b = BEASTS[e.type];
  const d = dist(e, p);
  if (e.distracted > 0) { e.intent = { kind: 'distracted', text: 'sniffing at the thrown stone' }; return; }
  if (e.hp <= e.maxHp / 4 && e.type !== 'beast' && e.type !== 'stoneback') {
    e.intent = { kind: 'flee', text: 'bloodied — about to FLEE' }; return;
  }
  if (b.style === 'charger' && d >= 2 && d <= 4 && (e.x === p.x || e.y === p.y)) {
    e.intent = { kind: 'charge', dx: Math.sign(p.x - e.x), dy: Math.sign(p.y - e.y),
      text: `CHARGE ${e.x === p.x ? (p.y > e.y ? 'south' : 'north') : (p.x > e.x ? 'east' : 'west')} next turn (${e.dmg + 2} dmg) — brace or sidestep` };
    return;
  }
  if (b.style === 'ranged' && d <= 6 && lineClear(state.region, e, p)) {
    e.intent = { kind: 'spit', text: `SPIT next turn (${e.dmg} dmg) — break line of sight` }; return;
  }
  if (b.style === 'armored') {
    e.intent = { kind: 'brace', text: 'shell shut: strikes glance (1 dmg) — SHOVE it onto scree/ledge' }; return;
  }
  if (d === 1) { e.intent = { kind: 'lunge', text: `LUNGE next turn (${e.dmg} dmg)` }; return; }
  e.intent = { kind: 'stalk', text: b.tell };
}

// Damage the player, honouring brace and the rope's ledge save.
export function hurtPlayer(state, amount, cause) {
  if (state.player.bracing) {
    amount = Math.max(0, Math.floor(amount / 2));
    state.log(`You brace — the blow lands soft (${amount}).`);
  }
  state.player.hp -= amount;
  state.player.lastHurt = cause;
  if (state.player.hp <= 0 && !state.over) {
    state.over = 'death';
    state.deathCause = cause;
  }
}

function hazardDamage(state, e, tile) {
  if (tile === '*') return 4; // scree: shoved stonebacks crack their shells
  if (tile === '!') return 8; // ledge
  if (tile === '~') return 2; // ice slam
  if (tile === '%') return 3; // poison
  return 0;
}

// Player verbs. Each returns true if the turn was spent.
export function strike(state, e) {
  const b = BEASTS[e.type];
  let dmg = state.rng.int(2, 4);
  if (state.hasGear('spear')) dmg += e.type === 'beast' ? 5 : 2;
  if (b.style === 'armored' && !state.hasGear('spear')) {
    dmg = 1;
    state.log(`Your strike glances off the ${b.name}'s shell (1). Shove it (F) onto scree or a ledge.`);
  } else {
    state.log(`You strike the ${b.name} for ${dmg}${state.hasGear('spear') ? ' — the silver spear bites' : ''}.`);
  }
  e.hp -= dmg;
  if (e.hp <= 0) killEnemy(state, e, 'struck down');
  return true;
}

export function shove(state, e, dx, dy) {
  const b = BEASTS[e.type];
  if (state.player.stamina < 2) { state.log('Too winded to shove — wait (.) or eat.'); return false; }
  state.player.stamina -= 2;
  const nx = e.x + dx, ny = e.y + dy;
  const tile = tileAt(state.region, nx, ny);
  if (SOLID.has(tile)) {
    e.hp -= 3;
    state.log(`You slam the ${b.name} into the rock (3).`);
  } else if (passable(state.region, nx, ny, state.enemies, e)) {
    e.x = nx; e.y = ny;
    const hd = hazardDamage(state, e, tile);
    if (tile === '!') {
      e.hp -= hd;
      state.log(`SHOVE! The ${b.name} goes over the ledge (${hd})${e.hp > 0 ? ' and claws back up, broken' : ''}.`);
      if (e.hp > 0) { e.x -= dx; e.y -= dy; }
    } else if (hd > 0) {
      e.hp -= hd;
      state.log(`You shove the ${b.name} onto ${tile === '*' ? 'loose scree — shell cracks' : tile === '~' ? 'black ice' : 'poison'} (${hd}).`);
    } else {
      state.log(`You shove the ${b.name} back a step — breathing room, and its charge is spoiled.`);
    }
    e.intent = { kind: 'stalk', text: 'staggering from the shove' };
  } else {
    state.log('No room to shove it that way.');
    return false;
  }
  if (e.hp <= 0) killEnemy(state, e, 'shoved to its death');
  return true;
}

export function killEnemy(state, e, how) {
  e.dead = true;
  state.kills++;
  state.log(`${BEASTS[e.type].name} ${how}.`);
  if (e.type === 'beast') state.onBeastDown();
}

// The beasts act on the intent they announced last turn.
export function enemyTurn(state) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.dead || state.over) continue;
    if (dist(e, p) > 11 && e.type !== 'warden') { chooseIntent(state, e); continue; }
    if (e.distracted > 0) { e.distracted--; chooseIntent(state, e); continue; }
    const intent = e.intent;
    if (intent.kind === 'charge') {
      let moved = 0;
      while (moved < 4) {
        const nx = e.x + intent.dx, ny = e.y + intent.dy;
        if (nx === p.x && ny === p.y) {
          state.log(`The ${BEASTS[e.type].name} CHARGES into you!`);
          hurtPlayer(state, e.dmg + 2, `gored by a charging ${BEASTS[e.type].name}`);
          break;
        }
        if (!passable(state.region, nx, ny, state.enemies, e)) {
          e.hp -= 3;
          state.log(`The ${BEASTS[e.type].name}'s charge ends in rock (3 to it). Sidestepping works.`);
          if (e.hp <= 0) killEnemy(state, e, 'charged into stone');
          break;
        }
        e.x = nx; e.y = ny; moved++;
      }
    } else if (intent.kind === 'spit') {
      if (lineClear(state.region, e, p) && dist(e, p) <= 6) {
        state.log(`The spitter's glob hits you (${e.dmg}). Cover would have stopped it.`);
        hurtPlayer(state, e.dmg, 'melted by marsh spit');
      } else state.log('Spit splatters on the rock that covered you.');
    } else if (intent.kind === 'flee') {
      const away = stepToward(state.region, e, { x: e.x + Math.sign(e.x - p.x) * 4, y: e.y + Math.sign(e.y - p.y) * 4 }, state.enemies);
      if (away && !(away.x === p.x && away.y === p.y)) { e.x = away.x; e.y = away.y; }
      state.log(`The ${BEASTS[e.type].name} flees. Letting it go is also a choice.`);
    } else if (dist(e, p) === 1) {
      state.log(`The ${BEASTS[e.type].name} lunges (${e.dmg}).`);
      hurtPlayer(state, e.dmg, `torn by a ${BEASTS[e.type].name}`);
    } else {
      e.slow = !e.slow;
      const steps = e.type === 'warden' ? 2 : (BEASTS[e.type].style === 'armored' && e.slow ? 0 : 1);
      for (let i = 0; i < steps; i++) {
        const step = stepToward(state.region, e, p, state.enemies);
        if (!step || (step.x === p.x && step.y === p.y)) break;
        e.x = step.x; e.y = step.y;
      }
    }
    chooseIntent(state, e);
  }
  state.enemies = state.enemies.filter((e) => !e.dead);
}
