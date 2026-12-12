// Main: run state and the turn loop. One seed deals one quest; gear gates
// the dangers; finishing the quest changes the pass, and home is the win.

import { REGIONS, GEAR, QUESTS, PACK_SIZE, W, H } from './data.js';
import { makeRng } from './rng.js';
import { generateRegion, questForSeed, clueText, tileAt, changeThePass, SOLID } from './world.js';
import { makeEnemy, enemyTurn, strike, shove, hurtPlayer, chooseIntent, dist } from './combat.js';
import { render } from './render.js';
import { bindKeys } from './input.js';

const params = new URLSearchParams(location.search);
let state;

function freshState(seed) {
  const quest = questForSeed(seed);
  const regions = {};
  for (let n = 1; n <= 9; n++) regions[n] = generateRegion(seed, n, quest);
  const s = {
    seed, quest, questTitle: QUESTS[quest].title, questGoal: QUESTS[quest].goal,
    questTarget: QUESTS[quest].target, questDone: false, clue: clueText(quest), clueRead: false,
    regions, region: regions[1], enemies: [], regionEnemies: {},
    player: { x: 5, y: Math.floor(H / 2), hp: 18, maxHp: 18, stamina: 6, food: 8, bracing: false },
    pack: [], turn: 0, kills: 0, storm: false, over: null, deathCause: '',
    rng: makeRng(seed + ':play'), logLines: [],
    hasGear: (id) => s.pack.includes(id),
    log: (line) => { s.logLines.push(line); if (s.logLines.length > 40) s.logLines.shift(); },
    onBeastDown: () => { if (s.quest === 'beast' && !s.questDone) completeQuest(s, 'The beast is down.'); },
  };
  s.region.visited = true;
  enterRegion(s, 1, null);
  s.log(`Seed ${seed}. ${s.questTitle}: ${s.questGoal}`);
  s.log('Read the carved stone ? in 2 Pine Hollow — its clue is true. Exits wear their destination number.');
  return s;
}

function enterRegion(s, n, fromExit) {
  s.regionEnemies[s.region.n] = s.enemies;
  s.region = s.regions[n];
  s.region.visited = true;
  if (s.regionEnemies[n]) {
    s.enemies = s.regionEnemies[n];
  } else {
    s.enemies = s.region.spawns.map((sp) => makeEnemy(sp.type, sp.x, sp.y));
    if (s.storm && n !== 1) {
      s.enemies.push(makeEnemy('warden', 4, 4), makeEnemy('warden', W - 5, H - 5));
      s.log('Wardens pace this region — the changed pass hunts you. Salt (U) blinds them.');
    }
  }
  if (fromExit) {
    const back = s.region.exits.find((e) => e.to === fromExit);
    if (back) { s.player.x = back.x; s.player.y = back.y; }
  }
  for (const e of s.enemies) chooseIntent(s, e);
  if (n === 8 && !s.hasGear('bell') && !s.questDone) {
    s.log('The shrine curse bites the bell-less (3). The prayer bell is in 7 Dark Gallery.');
    hurtPlayer(s, 3, 'cursed on the Shrine Steps');
  }
  if (n === 4 && !s.hasGear('mask')) s.log('Poison gas: every marsh step costs 2 hp without the reed mask (in 2).');
  if (n === 6 && !s.hasGear('crampons')) s.log('Black ice: you will slide until rock stops you. Crampons are in 3 Scree Shelf.');
  if (n === 7 && !s.hasGear('lantern')) s.log('Darkness: sight shrinks to 2. The storm lantern is in 4 Poison Marsh.');
}

function completeQuest(s, how) {
  s.questDone = true;
  s.storm = true;
  s.log(`${how} QUEST DONE — and the mountain answers.`);
  for (const note of changeThePass(s.regions)) s.log(note);
  s.log('THE PASS HAS CHANGED. Get home to 1 Footpath Gate (>) alive.');
  // Wardens arrive in the region you stand in, at its edges.
  s.enemies.push(makeEnemy('warden', 3, 3), makeEnemy('warden', W - 4, 3));
}

function endTurn(s) {
  if (s.over) { render(s); return; }
  s.turn++;
  enemyTurn(s);
  s.player.bracing = false;
  s.player.stamina = Math.min(6, s.player.stamina + 1);
  if (s.turn % 14 === 0) {
    if (s.player.food > 0) { s.player.food--; s.log(`You eat on the move. Food left: ${s.player.food}.`); }
    else { hurtPlayer(s, 1, 'starved on the pass'); s.log('No food — hunger bites (1). Rations: r in 1 and 5.'); }
  }
  if (s.storm && s.turn % 9 === 0) {
    hurtPlayer(s, 1, 'frozen in the storm on the way home');
    s.log('The storm claws at you (1). Keep moving home.');
  }
  render(s);
}

function itemHere(s) {
  return s.region.items.find((i) => i.x === s.player.x && i.y === s.player.y);
}

const game = {
  get state() { return state; },
  note(line) { state.log(line); render(state); },
  toggleHelp() {
    const el = document.getElementById('help');
    el.style.display = el.style.display === 'flex' ? 'none' : 'flex';
  },
  newRun() {
    const seed = String(Math.floor(Math.random() * 90000) + 1000);
    history.replaceState(null, '', '?seed=' + seed);
    state = freshState(seed);
    render(state);
  },
  retry() { state = freshState(state.seed); render(state); },

  move(dx, dy) {
    const s = state, p = s.player;
    const foe = s.enemies.find((e) => e.x === p.x + dx && e.y === p.y + dy);
    if (foe) { strike(s, foe); endTurn(s); return; }
    let nx = p.x + dx, ny = p.y + dy;
    const exit = s.region.exits.find((e) => e.x === nx && e.y === ny);
    if (exit && exit.blocked) {
      s.log(`That way is sealed: ${exit.blocked}. The changed pass forces another route.`);
      render(s); return;
    }
    if (SOLID.has(tileAt(s.region, nx, ny))) { s.log('Rock. The mountain says no.'); render(s); return; }
    p.x = nx; p.y = ny;
    // Black ice: without crampons you slide until something stops you.
    if (tileAt(s.region, p.x, p.y) === '~' && !s.hasGear('crampons')) {
      let slid = 0;
      while (tileAt(s.region, p.x + dx, p.y + dy) === '~' && slid < 8) { p.x += dx; p.y += dy; slid++; }
      if (SOLID.has(tileAt(s.region, p.x + dx, p.y + dy)) && tileAt(s.region, p.x, p.y) === '~') {
        hurtPlayer(s, 2, 'slammed into rock on black ice');
        s.log('You slide across the ice and slam into rock (2). Crampons would have held.');
      } else s.log('You slide on black ice, arms windmilling. Crampons would have held.');
    }
    const tile = tileAt(s.region, p.x, p.y);
    if (tile === '%' && !s.hasGear('mask')) { hurtPlayer(s, 2, 'poisoned in the marsh'); s.log('Poison gas burns (2). The reed mask (2) counters this.'); }
    if (tile === '*' && s.rng.chance(0.4)) { hurtPlayer(s, 1, 'cut by loose scree'); s.log('Loose scree cuts you (1).'); }
    if (tile === '!' && !s.hasGear('rope')) { hurtPlayer(s, 3, 'fell from a ledge'); s.log('The ledge crumbles (3). A climbing rope (2) makes ledges safe.'); }
    else if (tile === '!' && s.hasGear('rope')) s.log('Your rope holds on the ledge.');
    const nowExit = s.region.exits.find((e) => e.x === p.x && e.y === p.y);
    if (nowExit && !nowExit.blocked) {
      const from = s.region.n;
      s.log(`You cross into ${nowExit.to} ${REGIONS[nowExit.to].name} — ${REGIONS[nowExit.to].danger}.`);
      enterRegion(s, nowExit.to, from);
      endTurn(s); return;
    }
    const item = itemHere(s);
    if (item) {
      if (item.kind === 'gear') s.log(`Here: ${GEAR[item.id].glyph} ${GEAR[item.id].name} — counters ${GEAR[item.id].counters}. Press G to take${s.pack.length >= PACK_SIZE ? ' (pack full: X drops first)' : ''}.`);
      else if (item.kind === 'clue') s.log('A carved stone ?. Press G to read the true clue.');
      else if (item.kind === 'relic') s.log('The Sun Relic $. Press G to take it — then the pass changes.');
      else if (item.kind === 'shrine') s.log('The shrine +. With the prayer bell, press G to ring it.');
      else if (item.kind === 'home') s.log(s.questDone ? 'Home gate >. Press G to come home and win.' : 'Home gate >. The quest is not done — the mountain still calls.');
      else if (item.kind === 'ration') s.log('A ration r. Press G to eat (+food, +3 hp).');
    }
    endTurn(s);
  },

  shoveDir(dx, dy) {
    const s = state;
    const foe = s.enemies.find((e) => e.x === s.player.x + dx && e.y === s.player.y + dy);
    if (!foe) { s.log('Nothing to shove there.'); render(s); return; }
    if (shove(s, foe, dx, dy)) endTurn(s); else render(s);
  },
  brace() {
    state.player.bracing = true;
    state.log('You brace behind your pack — the next hit lands at half strength, and charges break on you.');
    endTurn(state);
  },
  throwStone() {
    const s = state;
    const foe = s.enemies.filter((e) => dist(e, s.player) <= 5)
      .sort((a, b) => dist(a, s.player) - dist(b, s.player))[0];
    if (!foe) { s.log('No beast in stone range.'); render(s); return; }
    foe.distracted = 2;
    chooseIntent(s, foe);
    s.log(`Stone clatters away — the ${foe.type} turns to sniff it. Two free turns: reposition or strike.`);
    endTurn(s);
  },
  take() {
    const s = state, item = itemHere(s);
    if (!item) { s.log('Nothing here to take.'); render(s); return; }
    if (item.kind === 'gear') {
      if (s.pack.length >= PACK_SIZE) { s.log(`Pack full (${PACK_SIZE}). X drops your last item — carrying is a choice.`); render(s); return; }
      s.pack.push(item.id);
      s.region.items = s.region.items.filter((i) => i !== item);
      s.log(`Took ${GEAR[item.id].name} — counters ${GEAR[item.id].counters}.`);
    } else if (item.kind === 'ration') {
      s.player.food += 3; s.player.hp = Math.min(s.player.maxHp, s.player.hp + 3);
      s.region.items = s.region.items.filter((i) => i !== item);
      s.log('You eat well (+3 food, +3 hp).');
    } else if (item.kind === 'clue') {
      s.clueRead = true;
      s.log('You read the carved stone. The clue above is true — plan your pack around it.');
    } else if (item.kind === 'relic') {
      s.region.items = s.region.items.filter((i) => i !== item);
      if (s.quest === 'relic') completeQuest(s, 'The Sun Relic is yours.');
      else s.log('A pretty stone. Not your quest.');
    } else if (item.kind === 'shrine') {
      if (s.quest === 'curse' && s.hasGear('bell')) completeQuest(s, 'The bell rings; the curse breaks like ice.');
      else if (!s.hasGear('bell')) { hurtPlayer(s, 2, 'cursed at the shrine'); s.log('No bell, no mercy: the curse bites (2). Bell is in 7 Dark Gallery.'); }
      else s.log('The bell tolls. This seed asks something else of you.');
    } else if (item.kind === 'home') {
      if (s.questDone) { s.over = 'win'; s.log('You come down out of the storm, alive.'); }
      else s.log('Not yet. The quest first — then home.');
    }
    endTurn(s);
  },
  drop() {
    const s = state;
    const id = s.pack.pop();
    if (!id) { s.log('Pack already empty.'); render(s); return; }
    s.region.items.push({ kind: 'gear', id, x: s.player.x, y: s.player.y });
    s.log(`Dropped ${GEAR[id].name} here. Remember where — the way back is changed.`);
    render(s);
  },
  useGear() {
    const s = state;
    if (s.hasGear('ember')) {
      let hit = 0;
      for (const e of s.enemies) if (dist(e, s.player) <= 1) { e.hp -= 4; hit++; e.distracted = 1; }
      s.pack = s.pack.filter((id) => id !== 'ember');
      s.log(hit ? `Ember flask bursts (4 to ${hit} beast${hit > 1 ? 's' : ''}) — fire buys space.` : 'Ember flask wasted on empty air.');
      s.enemies = s.enemies.filter((e) => e.hp > 0);
      endTurn(s); return;
    }
    if (s.hasGear('salt') && s.enemies.some((e) => e.type === 'warden')) {
      for (const e of s.enemies) if (e.type === 'warden') { e.distracted = 3; chooseIntent(s, e); }
      s.pack = s.pack.filter((id) => id !== 'salt');
      s.log('Salt in their eyes — wardens reel, blind for 3 turns. Run.');
      endTurn(s); return;
    }
    s.log('Nothing to use: ember flask and salt pouch are the usable gear (U). The rest works by being carried.');
    render(s);
  },
  wait() {
    state.player.stamina = Math.min(6, state.player.stamina + 3);
    state.log('You wait, breath steadying (+stamina). Intents tick closer…');
    endTurn(state);
  },
};

// ---- Screenshot staging: real state, real rules, arranged moments. ----
function freeNear(s, x, y) {
  for (let r = 0; r < 12; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx, ny = y + dy;
        if (tileAt(s.region, nx, ny) === '.' &&
            !s.enemies.some((e) => e.x === nx && e.y === ny)) return { x: nx, y: ny };
      }
  return { x, y };
}

function stageShot(name) {
  const s = state;
  s.clueRead = true;
  const exploredAll = () => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) s.region.explored.add(x + ',' + y);
  };
  if (name === 'cover') {
    enterRegion(s, 5, null);
    for (const n of [2, 3, 4]) s.regions[n].visited = true;
    s.pack = ['crampons', 'mask', 'spear'];
    s.player.hp = 14; s.player.food = 5; s.turn = 87; s.kills = 3;
    const c = freeNear(s, 22, 11);
    s.player.x = c.x; s.player.y = c.y;
    s.enemies = [makeEnemy('stoneback', c.x + 1, c.y), makeEnemy('goat', c.x - 3, c.y)];
    s.region.tiles[c.y][c.x + 2] = '*'; // scree behind the stoneback: the shove answer
    chooseIntent(s, s.enemies[0]); chooseIntent(s, s.enemies[1]);
    s.log('The goat paws stone on your left; the stoneback shuts its shell ahead.');
    s.log('Strike glances. Shove (F→) puts the stoneback on scree *. Brace (B) eats the charge.');
  } else if (name === 'gate') {
    enterRegion(s, 6, null);
    for (const n of [2, 3, 4, 5]) s.regions[n].visited = true;
    s.pack = ['crampons', 'mask', 'lantern', 'spear'];
    s.player.hp = 15; s.turn = 132; s.kills = 5;
    const c = freeNear(s, 20, 11);
    s.player.x = c.x; s.player.y = c.y;
    s.enemies = [makeEnemy('goat', c.x + 3, c.y)];
    chooseIntent(s, s.enemies[0]);
    s.log('GEAR GATE: black ice ~ fills the Icefall. Iron crampons hold; bare boots slide into rock.');
    s.log('Pack is full (4/4) — the rope stayed in Pine Hollow. Carrying is a choice.');
  } else if (name === 'return') {
    s.questDone = true; s.storm = true;
    changeThePass(s.regions);
    enterRegion(s, 6, null);
    for (let n = 1; n <= 9; n++) s.regions[n].visited = true;
    s.pack = ['crampons', 'salt', 'spear'];
    s.player.hp = 9; s.player.food = 2; s.turn = 214; s.kills = 8;
    const blocked = s.region.exits.find((e) => e.to === 9);
    const c = freeNear(s, blocked ? blocked.x - 6 : 30, blocked ? blocked.y : 11);
    s.player.x = c.x; s.player.y = c.y;
    s.enemies = [makeEnemy('warden', c.x - 3, c.y), makeEnemy('warden', c.x, c.y + 3)];
    for (const e of s.enemies) chooseIntent(s, e);
    s.log('THE PASS HAS CHANGED: avalanche seals 6⇄9 (X), the marsh froze, scree iced over.');
    s.log('Wardens hunt the way home. Salt (U) blinds them; braziers o block them.');
  } else if (name === 'end') {
    s.questDone = true; s.storm = true;
    enterRegion(s, 1, null);
    for (let n = 1; n <= 9; n++) s.regions[n].visited = true;
    s.pack = ['crampons', 'spear'];
    s.player.hp = 6; s.turn = 261; s.kills = 9;
    const c = freeNear(s, 6, 11);
    s.player.x = c.x; s.player.y = c.y;
    s.enemies = [];
    s.over = 'win';
    s.log('You come down out of the storm, alive. Death would have ended the run just as finally.');
  }
  exploredAll();
  render(s);
}

state = freshState(params.get('seed') || '714');
bindKeys(game);
if (params.get('shot')) stageShot(params.get('shot'));
else render(state);
window.__shotReady = true;
window.__game = game;
