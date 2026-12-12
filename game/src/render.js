// Rendering: big-glyph ASCII map plus quest / pack / foe-intent / pass panels.
import { W, H, tileAt } from './world.js';
import { GEAR, FOES, REGION_NAMES } from './catalog.js';
import { regionOf, intentOf } from './combat.js';
import { objectiveHint } from './quest.js';

const GLYPH = { wall: '^', tree: 'T', rock: '^', grass: ',', path: '.', snow: '*', ice: '=',
  water: '~', thorn: '%', scree: ':', dark: '.', curse: 'x', fire: '&', shrine: '+',
  exit: '>', gear: '?', clue: 'i', obj: '*', home: 'H', trap: 'v' };
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function renderAll(s) {
  const region = regionOf(s);
  document.getElementById('seedbox').innerHTML =
    `SEED ${s.seed} · R new seed<br>turn ${s.turns} · ${s.quest.done ? 'RETURN DOWN!' : 'climb ↑'}`;
  document.getElementById('regionbar').innerHTML =
    `<span>REGION ${s.regionIdx + 1}/9 — ${esc(region.name)}${region.changed ? ' · STORM!' : ''}</span>` +
    `<span>@ you · red foe · orange = striking next</span>`;
  renderMap(s, region);
  renderSide(s, region);
  const logEl = document.getElementById('log');
  logEl.innerHTML = s.log.slice(-4).map((l) => `<div class="${l.cls}">${esc(l.msg)}</div>`).join('');
  renderOverlay(s);
}

function renderMap(s, region) {
  let html = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let glyph, cls;
    const foe = region.foes.find((f) => f.x === x && f.y === y);
    const gear = region.gear.find((g) => g.x === x && g.y === y);
    if (x === s.px && y === s.py) { glyph = '@'; cls = 'player'; }
    else if (foe) {
      const hot = intentOf(s, foe).includes('next turn');
      glyph = FOES[foe.kind].glyph; cls = hot ? 'intent' : (foe.kind === 'wraith' || foe.kind === 'beast' ? 'foe2' : 'foe');
    } else if (gear) { glyph = GEAR[gear.id].glyph; cls = 'gear'; }
    else {
      const tile = tileAt(region, x, y);
      glyph = tile === 'exit' && region.exits.find((e) => e.x === x && e.y === y && e.to < s.regionIdx) ? '<' : GLYPH[tile] || '.';
      if (tile === 'dark') glyph = ':';
      cls = tile;
    }
    html += `<div class="cell ${cls}">${glyph}</div>`;
  }
  document.getElementById('map').innerHTML = html;
}

function renderSide(s, region) {
  const nearFoes = region.foes
    .map((f) => ({ f, d: Math.max(Math.abs(f.x - s.px), Math.abs(f.y - s.py)) }))
    .sort((a, b) => a.d - b.d).slice(0, 3);
  const packSlots = [0, 1, 2, 3].map((i) => s.pack[i]
    ? `<span class="slot">${GEAR[s.pack[i]].glyph} ${GEAR[s.pack[i]].name}</span>`
    : '<span class="slot empty">empty</span>').join('');
  const pass = REGION_NAMES.map((name, i) => {
    const cls = i === s.regionIdx ? 'cur' : i === s.quest.target && !s.quest.done ? 'tgt' : s.regions[i].visited ? 'vis' : '';
    return `<div class="rg ${cls}">${i + 1}<br>${esc(name.split(' ')[0])}</div>`;
  }).join('');
  document.getElementById('side').innerHTML = `
  <div class="panel" id="quest"><h2>QUEST — ONE PER SEED</h2>
    <b>${s.quest.title}</b> in ${REGION_NAMES[s.quest.target]} (region ${s.quest.target + 1}/9)<br>
    ${esc(objectiveHint(s.quest))}<br>
    <span class="clueTxt">TRUE CLUE: ${esc(s.clue || 'a clue stone (i) waits in region 2 — read it with G. It never lies.')}</span></div>
  <div class="panel"><h2>YOU — HP ${s.hp}/${s.maxhp} · STAMINA ${s.stam}/6</h2>
    <div class="bar"><i style="width:${(s.hp / s.maxhp) * 100}%"></i></div>
    <div class="bar stam" style="margin-top:4px"><i style="width:${(s.stam / 6) * 100}%"></i></div>
    PACK ${s.pack.length}/4 (carrying is a choice):<br>${packSlots}
    ${s.needMsg ? `<div class="need">⚠ ${esc(s.needMsg)}</div>` : '<div>Gear gates danger: parka=cold · rope=flood · lantern=dark · salt/bell=curse · spear/snare=beast</div>'}</div>
  <div class="panel"><h2>FOE INTENT — CHOOSE YOUR COUNTER</h2>
    ${nearFoes.length ? nearFoes.map(({ f }) =>
      `<div><b>${FOES[f.kind].glyph} ${FOES[f.kind].name}</b> hp ${f.hp ?? FOES[f.kind].hp} — <span class="need">${intentOf(s, f)}</span><br>counter: ${FOES[f.kind].counter}</div>`).join('')
      : 'No foes near. The mountain is listening.'}
    <div>B brace · F+dir shove onto danger · T throw stone · step off the line</div></div>
  <div class="panel"><h2>THE PASS — 9 CONNECTED REGIONS</h2><div id="pass">${pass}</div>
    <div>yellow = you · red edge = quest target · shortcuts at regions 3↔6, 5↔8 · feats: ${s.feats.length} · foes outwitted: ${s.outwitted}</div></div>`;
}

function renderOverlay(s) {
  const overlay = document.getElementById('overlay'), card = document.getElementById('card');
  if (s.showHelp) {
    overlay.style.display = 'flex';
    card.innerHTML = `<h2>HOW TO CLIMB</h2>
    <p>One seed = one pass of 9 connected regions + one quest. Read the true clue (i, region 2),
    carry only 4 of 12 gear, and let gear gate the danger: parka/cold, rope/flood, lantern/dark,
    salt-or-bell/curse, spear/snare/beast, crampons/ice, shears/thorns.</p>
    <p>Foes telegraph intent — POUNCE, CHARGE, SPIT, HOWL, DRAIN, AMBUSH, MAUL. Answer with
    <b>B</b> brace, <b>F+dir</b> shove onto danger ground, <b>T</b> thrown stone, salt lines,
    snares, choke points, or simply stepping off the line. Bump to strike. <b>G</b> take/read/rest,
    <b>X</b> drop, <b>U</b> use gear, <b>.</b> wait, <b>R</b> new seed.</p>
    <p>Finish the quest and the pass changes: storm, avalanche, flood, wardens on your scent.
    Get back to Pine Hollow alive. Death ends the run.</p><p>Press any key.</p>`;
    return;
  }
  if (!s.started) {
    overlay.style.display = 'flex';
    card.innerHTML = `<h2>^ WHEN THE MOUNTAIN CALLS ^</h2>
    <p><b>${s.quest.title}</b> — ${esc(s.quest.verb)}</p>
    <p>Seed ${s.seed} · 9 regions · 12 gear (pack holds 4) · 10 foe kinds with telegraphed intent ·
    traps, shrines, campfires, feats. The clue stone in region 2 tells the truth.</p>
    <p>Move WASD/arrows/hjkl · B brace · F+dir shove · T throw · G take/read/rest · ? help</p>
    <p><b>Press any key to climb.</b> Original ASCII — no external assets.</p>`;
    return;
  }
  if (s.over) {
    overlay.style.display = 'flex';
    const visited = s.regions.filter((r) => r.visited).length;
    card.innerHTML = `<h2>${s.won ? '★ YOU CAME BACK DOWN ★' : '† THE MOUNTAIN KEEPS YOU †'}</h2>
    <p><b>${s.won ? 'QUEST COMPLETE' : 'RUN ENDED'} — ${s.quest.title}</b>
    ${s.won ? 'Objective done and home alive, through a storm-changed pass.' : 'Killed by ' + esc(s.deathCause || 'the pass') + '. Death ends the run.'}</p>
    <p>Seed ${s.seed} · regions visited ${visited}/9 · foes outwitted ${s.outwitted} (kills ${s.kills}) ·
    turns ${s.turns} · HP left ${s.hp}/${s.maxhp}</p>
    <p>Gear carried: ${s.pack.map((g) => GEAR[g].name).join(', ') || 'none'}<br>
    Feats (${s.feats.length}): ${s.feats.join(' · ') || 'none yet'}</p>
    <p>Press <b>R</b> for a new seed — a new pass, a new quest. Original ASCII, no external assets.</p>`;
    return;
  }
  overlay.style.display = 'none';
}
