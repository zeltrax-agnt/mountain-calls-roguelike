// Combat and turns: telegraphed foe intents, counters, gear gates and the tactical choice.
import { FOES, GEAR, DANGERS } from './catalog.js';
import { W, H, key, tileAt, isSolid, foeAt, exitAt, makeFoe } from './world.js';
import { clueText, changeThePass } from './quest.js';

export const regionOf = (s) => s.regions[s.regionIdx];
export const hasGear = (s, id) => s.pack.includes(id);
export function log(s, msg, cls = '') { s.log.push({ msg, cls }); if (s.log.length > 40) s.log.shift(); }
export function feat(s, name) { if (!s.feats.includes(name)) { s.feats.push(name); log(s, 'FEAT: ' + name, 'good'); } }
const dist = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));

export function intentOf(s, foe) {
  const d = dist(foe.x, foe.y, s.px, s.py);
  if (foe.snared > 0) return 'SNARED — strike it now!';
  if (foe.stunned > 0) return 'STUNNED';
  if (foe.distracted > 0) return 'DISTRACTED by your stone';
  if (d > 7) return 'STALKING';
  return FOES[foe.kind].intent + ' next turn!';
}

function damagePlayer(s, dmg, why) {
  if (s.braced && dmg > 0) { dmg = Math.max(0, dmg - 2); s.momentum = true; log(s, `You brace — ${why} barely lands (${dmg}). Momentum: next strike +1.`, 'good'); feat(s, 'Braced through a telegraphed hit'); }
  s.hp -= dmg;
  if (s.hp <= 0) { s.hp = 0; s.over = true; s.won = false; s.deathCause = why; log(s, 'You fall. The mountain keeps you.', 'warn'); }
}
function damageFoe(s, foe, dmg, why) {
  foe.hp -= dmg;
  log(s, `${why} ${FOES[foe.kind].name} takes ${dmg} (hp ${Math.max(0, foe.hp)}).`);
  if (foe.kind === 'beast' && foe.hp <= 4 && !s.quest.done) {
    regionOf(s).foes = regionOf(s).foes.filter((f) => f !== foe);
    s.outwitted++; feat(s, 'Drove out the Great Beast');
    return completeObjective(s, 'The Great Beast breaks and flees over the col — driven out!');
  }
  if (foe.hp <= 0) {
    regionOf(s).foes = regionOf(s).foes.filter((f) => f !== foe);
    s.kills++; s.outwitted++; feat(s, 'First blood in the pass');
    log(s, `${FOES[foe.kind].name} is down.`, 'good');
  }
}
export function completeObjective(s, msg) {
  if (s.quest.done) return;
  s.quest.done = true;
  log(s, msg, 'good'); feat(s, 'Quest objective done');
  for (const n of changeThePass(s)) log(s, n, 'warn');
}

export function tryMove(s, dx, dy) {
  if (s.over) return;
  const region = regionOf(s), nx = s.px + dx, ny = s.py + dy;
  const foe = foeAt(region, nx, ny);
  if (foe) { // bump = strike; spear and a held foe make it decisive
    // Momentum: striking a foe whose intent you just braced through hits harder.
    let dmg = 2 + (hasGear(s, 'spear') ? 2 : 0) + (foe.snared > 0 || foe.stunned > 0 ? 2 : 0) + (s.momentum ? 1 : 0);
    if (s.momentum) { log(s, 'MOMENTUM: your counter-strike lands +1.', 'good'); s.momentum = false; }
    damageFoe(s, foe, dmg, 'You strike —');
    return endTurn(s);
  }
  const tile = tileAt(region, nx, ny);
  if (isSolid(tile)) { log(s, 'Blocked by ' + tile + '. Shove foes onto danger ground instead (F+dir).'); return; }
  const danger = DANGERS[tile];
  if (danger && !danger.gear.some((g) => hasGear(s, g))) {
    const need = danger.gear.map((g) => GEAR[g].name).join(' or ');
    s.needMsg = `${danger.label.toUpperCase()} ahead — you need ${need}. Pack holds ${s.pack.length}/4: choose what to carry.`;
    if (danger.hard) { log(s, `STOPPED: ${danger.label} bars the way. You need ${need} (find it in the pass, drop gear with X to make room).`, 'warn'); return; }
    log(s, `${danger.label} bites (${danger.dmg}) — ${need} would make it safe.`, 'warn');
    s.px = nx; s.py = ny; damagePlayer(s, danger.dmg, danger.label);
    return endTurn(s);
  }
  s.px = nx; s.py = ny; s.needMsg = '';
  if (tile === 'trap' && !hasGear(s, 'boots') && !hasGear(s, 'crampons')) {
    region.tiles[key(nx, ny)] = 'scree';
    log(s, 'TRAP! Scree drops underfoot (2). Goat boots or crampons would have held.', 'warn');
    damagePlayer(s, 2, 'a scree trap');
  }
  const exit = exitAt(region, nx, ny);
  if (exit) return travel(s, exit);
  if (tile === 'home' && s.quest.done) {
    s.over = true; s.won = true; log(s, 'You are down. The mountain lets you go — this time.', 'good'); return;
  }
  if (tile === 'obj') return touchObjective(s);
  const gearHere = region.gear.find((g) => g.x === nx && g.y === ny);
  if (gearHere) log(s, `Gear here: ${GEAR[gearHere.id].name} — counters ${GEAR[gearHere.id].counters}. Press G to take (pack ${s.pack.length}/4).`, 'good');
  endTurn(s);
}

function travel(s, exit) {
  const from = s.regionIdx;
  s.regionIdx = exit.to;
  const region = regionOf(s);
  region.visited = true;
  const back = region.exits.find((e) => e.to === from) || region.exits[0];
  s.px = Math.max(1, Math.min(W - 2, back.x + (back.x < W / 2 ? 1 : -1)));
  s.py = back.y;
  log(s, `Region ${s.regionIdx + 1}/9: ${region.name}${region.changed ? ' — CHANGED by the storm!' : ''}.`, 'good');
  if (region.changed) feat(s, 'Backtracked through the changed pass');
  endTurn(s);
}

function touchObjective(s) {
  const q = s.quest;
  if (q.done) return endTurn(s);
  if (q.kind === 'relic') { completeObjective(s, 'You lift the SUN RELIC (*). It is heavier than it looks.'); }
  else if (q.kind === 'curse') {
    if (hasGear(s, 'salt') || hasGear(s, 'bell')) completeObjective(s, 'Salt and bell-song crack the ward — THE CURSE BREAKS.');
    else { log(s, 'The curse ward will not open: you need a Salt pouch or Ward bell. The clue told the truth.', 'warn'); s.needMsg = 'CURSE WARD — need Salt pouch or Ward bell.'; }
  } else log(s, 'The beast den. Drive the Great Beast out: snare it (U), then spear it while held.', 'warn');
  endTurn(s);
}

export function shove(s, dx, dy) {
  if (s.over || s.stam < 1) { if (s.stam < 1) log(s, 'No stamina — wait (.) or rest at a campfire.'); return; }
  const region = regionOf(s), foe = foeAt(region, s.px + dx, s.py + dy);
  if (!foe) { log(s, 'Shove needs a foe beside you: F then a direction.'); return; }
  s.stam--;
  const tx = foe.x + dx, ty = foe.y + dy, tile = tileAt(region, tx, ty);
  if (isSolid(tile) || foeAt(region, tx, ty)) { damageFoe(s, foe, 2, 'Slammed into rock —'); return endTurn(s); }
  foe.x = tx; foe.y = ty; foe.stunned = Math.max(foe.stunned, 1);
  const danger = DANGERS[tile];
  if (danger || tile === 'trap') { feat(s, 'Shoved a foe onto danger ground'); damageFoe(s, foe, 3, `Shoved onto ${danger ? danger.label : 'a trap'} —`); }
  else log(s, `You shove the ${FOES[foe.kind].name} back — it loses its telegraphed move.`, 'good');
  endTurn(s);
}
export function brace(s) { s.braced = true; s.stam = Math.min(6, s.stam + 1); log(s, 'You BRACE: next hit −2, charges stop dead. Watch foe intent, then choose.', 'good'); endTurn(s); }
export function throwStone(s) {
  const region = regionOf(s);
  const foes = region.foes.filter((f) => dist(f.x, f.y, s.px, s.py) <= 6).sort((a, b) => dist(a.x, a.y, s.px, s.py) - dist(b.x, b.y, s.px, s.py));
  if (!foes.length) { log(s, 'No foe in stone range.'); return; }
  if (s.stam < 1) { log(s, 'No stamina to throw.'); return; }
  s.stam--; const foe = foes[0];
  foe.distracted = 2; feat(s, 'Distracted a foe with a thrown stone');
  log(s, `Stone clatters away — ${FOES[foe.kind].name} turns toward the noise (distracted 2 turns). Slip past or strike.`, 'good');
  endTurn(s);
}
export function interact(s) {
  const region = regionOf(s);
  const near = (x, y) => dist(x, y, s.px, s.py) <= 1;
  const gearHere = region.gear.find((g) => near(g.x, g.y));
  if (gearHere) {
    if (s.pack.length >= 4) { log(s, `Pack full (4/4). Drop something (X) to take the ${GEAR[gearHere.id].name} — carrying is a choice.`, 'warn'); return; }
    region.gear = region.gear.filter((g) => g !== gearHere);
    s.pack.push(gearHere.id);
    log(s, `Took ${GEAR[gearHere.id].name}: ${GEAR[gearHere.id].use}. Pack ${s.pack.length}/4.`, 'good');
    return endTurn(s);
  }
  if (region.clueAt && near(region.clueAt.x, region.clueAt.y)) {
    s.quest.clueRead = true; s.clue = clueText(s.quest); feat(s, 'Read the true clue');
    log(s, 'CLUE: ' + s.clue, 'good'); return endTurn(s);
  }
  for (let y = s.py - 1; y <= s.py + 1; y++) for (let x = s.px - 1; x <= s.px + 1; x++) {
    const t = tileAt(region, x, y);
    if (t === 'fire') { s.hp = Math.min(s.maxhp, s.hp + 5); s.stam = 6; feat(s, 'Rested at a campfire'); log(s, 'Campfire rest: +5 HP, stamina full. The pass waits.', 'good'); return endTurn(s); }
    if (t === 'shrine') { s.hp = Math.min(s.maxhp, s.hp + 3); feat(s, 'Prayed at a shrine'); log(s, 'Shrine blessing: +3 HP. Bells answer somewhere above.', 'good'); return endTurn(s); }
    if (t === 'obj') return touchObjective(s);
  }
  log(s, 'Nothing to take/read/rest here. G works on gear, clue stones, campfires, shrines.');
}
export function dropGear(s) {
  if (!s.pack.length) { log(s, 'Pack is empty.'); return; }
  const id = s.pack.pop();
  regionOf(s).gear.push({ id, x: s.px, y: s.py });
  log(s, `Dropped ${GEAR[id].name} here. Pack ${s.pack.length}/4.`);
  endTurn(s);
}
export function useGear(s) {
  const region = regionOf(s);
  if (hasGear(s, 'salt')) { region.salt = region.salt || []; region.salt.push({ x: s.px, y: s.py }); feat(s, 'Laid a salt line'); log(s, 'Salt line laid: curse-foes will not cross your tile ring.', 'good'); return endTurn(s); }
  if (hasGear(s, 'bell')) { let n = 0; for (const f of region.foes) if (dist(f.x, f.y, s.px, s.py) <= 4) { f.stunned = 2; n++; } feat(s, 'Rang the ward bell'); log(s, `Ward bell rings — ${n} foe(s) stunned.`, 'good'); return endTurn(s); }
  if (hasGear(s, 'snare')) { region.snares = region.snares || []; region.snares.push({ x: s.px, y: s.py }); log(s, 'Snare set on your tile. Lure the beast (or any charger) onto it.', 'good'); return endTurn(s); }
  if (hasGear(s, 'ember')) { s.hp = Math.min(s.maxhp, s.hp + 4); log(s, 'Ember box warmth: +4 HP, light against storm-dark.', 'good'); return endTurn(s); }
  log(s, 'No usable gear carried (salt / bell / snare / ember box work with U).');
}
export function waitTurn(s) { s.stam = Math.min(6, s.stam + 2); log(s, 'You wait and watch their intent.'); endTurn(s); }

function endTurn(s) {
  if (s.over) return;
  s.turns++;
  foeTurn(s);
  s.braced = false;
  if (s.turns % 3 === 0) s.stam = Math.min(6, s.stam + 1);
}
function foeTurn(s) {
  const region = regionOf(s);
  for (const foe of [...region.foes]) {
    if (s.over) return;
    if (foe.hp === null) foe.hp = FOES[foe.kind].hp;
    if (foe.stunned > 0) { foe.stunned--; continue; }
    if (foe.snared > 0) { foe.snared--; continue; }
    if (foe.distracted > 0) { foe.distracted--; stepFoe(s, foe, Math.sign(foe.x - s.px), Math.sign(foe.y - s.py)); continue; }
    const d = dist(foe.x, foe.y, s.px, s.py);
    if (d > 8 && foe.kind !== 'warden') continue;
    const spec = FOES[foe.kind];
    foe.timer++;
    // Telegraph then strike: intent was shown last turn; counters (brace/spear/mirror/salt) answer it.
    if (spec.intent === 'SPIT' && d <= 5 && d > 1 && foe.timer % 2 === 0) {
      if (hasGear(s, 'mirror')) { log(s, 'Spit glances off your sun mirror.', 'good'); feat(s, 'Mirror turned a spit'); }
      else { log(s, `${spec.name} SPITS (telegraphed!) — break line of sight next time.`, 'warn'); damagePlayer(s, spec.dmg, 'spit'); }
      continue;
    }
    if (spec.intent === 'HOWL' && foe.timer % 4 === 0) {
      region.foes.push(makeFoe('wolf', foe.x + 1, foe.y));
      log(s, 'HOWL! A wolf answers — kill howlers first.', 'warn'); continue;
    }
    if (spec.intent === 'DRAIN' && d <= 3 && foe.timer % 2 === 0) {
      const dmg = hasGear(s, 'salt') || hasGear(s, 'bell') ? 1 : spec.dmg;
      log(s, `${spec.name} DRAINS you (${dmg})${dmg < spec.dmg ? ' — salt/bell blunts it' : ' — carry salt or a bell'}.`, 'warn');
      damagePlayer(s, dmg, 'curse drain'); continue;
    }
    if (d <= 1) {
      if ((spec.intent === 'CHARGE' || spec.intent === 'MAUL') && hasGear(s, 'spear')) {
        log(s, `Your spear stops the ${spec.name}'s ${spec.intent} cold.`, 'good'); feat(s, 'Spear stopped a charge'); continue;
      }
      log(s, `${spec.name} ${spec.intent}S you (${spec.dmg}) — it was telegraphed: brace, shove, or step off.`, 'warn');
      damagePlayer(s, spec.dmg, spec.name);
      continue;
    }
    const steps = foe.kind === 'warden' ? 2 : 1;
    for (let i = 0; i < steps; i++) stepFoe(s, foe, Math.sign(s.px - foe.x), Math.sign(s.py - foe.y));
  }
}
function stepFoe(s, foe, dx, dy) {
  const region = regionOf(s);
  for (const [mx, my] of [[dx, dy], [dx, 0], [0, dy]]) {
    const nx = foe.x + mx, ny = foe.y + my;
    if ((mx === 0 && my === 0) || (nx === s.px && ny === s.py)) continue;
    if (isSolid(tileAt(region, nx, ny)) || foeAt(region, nx, ny)) continue;
    if ((region.salt || []).some((t) => dist(t.x, t.y, nx, ny) <= 1) && (foe.kind === 'wraith')) {
      log(s, 'The wraith recoils from your salt line.', 'good'); return;
    }
    foe.x = nx; foe.y = ny;
    const snare = (region.snares || []).find((t) => t.x === nx && t.y === ny);
    if (snare) { foe.snared = 3; region.snares = region.snares.filter((t) => t !== snare); feat(s, 'Snared a foe'); log(s, `${FOES[foe.kind].name} is SNARED (3 turns) — strike it now!`, 'good'); }
    return;
  }
}
