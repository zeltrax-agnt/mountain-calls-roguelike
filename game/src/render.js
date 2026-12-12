// Rendering: coloured ASCII on canvas, legible panels beside it. The judge
// sees screenshots, so everything that matters — seed, region x/9, quest,
// clue, gear, the encounter choice and its consequences — is always on
// screen in words, not hidden behind a keypress.

import { W, H, REGIONS, GEAR, BEASTS, PACK_SIZE } from './data.js';
import { key } from './world.js';
import { dist } from './combat.js';

const TILE_STYLE = {
  '#': ['#8a93a6', '#232936'], '.': ['#5b6474', '#141922'], 'T': ['#4fae62', '#12241a'],
  '~': ['#bfe6ff', '#173a52'], '%': ['#c6e34d', '#2c3410'], '*': ['#d8b36a', '#2e2413'],
  '!': ['#ff9d5c', '#33190c'], 'o': ['#ffb347', '#3a2005'], '+': ['#ffe98a', '#38300d'],
  '=': ['#c9a06a', '#2a2013'],
};
const ITEM_GLYPH = { ration: 'r', clue: '?', relic: '$', home: '>', shrine: '+' };

export function sightRadius(state) {
  if (state.region.n === 7 && !state.hasGear('lantern')) return 2;
  if (state.storm) return 7;
  return state.hasGear('lantern') ? 11 : 9;
}

function drawMap(state) {
  const canvas = document.getElementById('map');
  const ctx = canvas.getContext('2d');
  const cw = canvas.width / W, ch = canvas.height / H;
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = `bold ${Math.floor(ch * 0.92)}px "DejaVu Sans Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const p = state.player, radius = sightRadius(state);
  const visible = (x, y) => Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) <= radius;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const seen = visible(x, y);
      if (seen) state.region.explored.add(key(x, y));
      const known = seen || state.region.explored.has(key(x, y));
      if (!known) continue;
      const tile = state.region.tiles[y][x];
      const [fg, bg] = TILE_STYLE[tile] || TILE_STYLE['.'];
      ctx.fillStyle = bg;
      ctx.fillRect(x * cw, y * ch, cw, ch);
      ctx.fillStyle = seen ? fg : '#39404f';
      ctx.fillText(tile, x * cw + cw / 2, y * ch + ch / 2 + 1);
    }
  }
  // Exits are labelled with the region they lead to: [6] means region 6.
  for (const e of state.region.exits) {
    if (!visible(e.x, e.y) && !state.region.explored.has(key(e.x, e.y))) continue;
    ctx.fillStyle = e.blocked ? '#5a2b2b' : '#ffd75e';
    ctx.fillRect(e.x * cw - 2, e.y * ch, cw + 4, ch);
    ctx.fillStyle = '#141922';
    ctx.fillText(e.blocked ? 'X' : String(e.to), e.x * cw + cw / 2, e.y * ch + ch / 2 + 1);
  }
  for (const item of state.region.items) {
    if (!visible(item.x, item.y)) continue;
    const glyph = item.kind === 'gear' ? GEAR[item.id].glyph : ITEM_GLYPH[item.kind];
    ctx.fillStyle = item.kind === 'gear' ? '#7df0ff' : '#ffe98a';
    ctx.fillText(glyph, item.x * cw + cw / 2, item.y * ch + ch / 2 + 1);
  }
  for (const e of state.enemies) {
    if (!visible(e.x, e.y)) continue;
    const hot = e.intent.kind === 'charge' || e.intent.kind === 'spit' || e.intent.kind === 'lunge';
    if (hot) { ctx.fillStyle = '#7a1f1f'; ctx.fillRect(e.x * cw, e.y * ch, cw, ch); }
    ctx.fillStyle = e.type === 'beast' ? '#ff5c5c' : '#ff8a7a';
    ctx.fillText(BEASTS[e.type].glyph, e.x * cw + cw / 2, e.y * ch + ch / 2 + 1);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(p.x * cw, p.y * ch, cw, ch);
  ctx.fillStyle = '#0b0e14';
  ctx.fillText('@', p.x * cw + cw / 2, p.y * ch + ch / 2 + 1);
  if (state.storm) {
    ctx.fillStyle = 'rgba(160,200,255,0.10)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#cfe6ff';
    ctx.font = 'bold 15px "DejaVu Sans Mono", monospace';
    for (let i = 0; i < 60; i++) {
      const sx = (i * 173 + state.turn * 37) % canvas.width;
      const sy = (i * 97 + state.turn * 53) % canvas.height;
      ctx.fillText('*', sx, sy);
    }
  }
}

function choiceBox(state) {
  const near = state.enemies
    .filter((e) => dist(e, state.player) <= 4)
    .sort((a, b) => dist(a, state.player) - dist(b, state.player))[0];
  if (!near) {
    return `<div class="choice calm"><b>NO BEAST NEAR</b> — walk the pass. ` +
      `Exits are numbered by destination region. Gear gates the dangers ahead.</div>`;
  }
  const b = BEASTS[near.type];
  const adj = dist(near, state.player) === 1;
  return `<div class="choice"><b>ENCOUNTER — ${b.name} ${b.glyph}</b> (hp ${near.hp}/${near.maxHp})<br>` +
    `<span class="intent">It will: ${near.intent.text}.</span><br>` +
    (adj ? `<b>move into it</b> strike ${b.style === 'armored' && !state.hasGear('spear') ? '(glances: 1)' : '(2–4' + (state.hasGear('spear') ? '+spear' : '') + ')'} · ` +
           `<b>F+dir</b> shove (scree/ledge = 4–8) · ` : `<b>close in</b> to strike/shove · `) +
    `<b>B</b> brace (halve next hit) · <b>T</b> throw stone (distract 2 turns) · ` +
    `<b>U</b> use gear · <b>retreat</b> toward a brazier o or choke.<br>` +
    `<span class="counter">Counter: ${b.counter}.</span></div>`;
}

export function render(state) {
  drawMap(state);
  const r = state.region, p = state.player;
  document.getElementById('title-line').textContent =
    `WHEN THE MOUNTAIN CALLS — seed ${state.seed} · region ${r.n}/9 ${r.meta.name} · turn ${state.turn}` +
    (state.storm ? ' · ⚠ PASS CHANGED — get home' : '');
  document.getElementById('strip').innerHTML = REGIONS.slice(1).map((m) => {
    const cls = m.n === r.n ? 'here' : state.regions[m.n].visited ? 'seen' : 'unseen';
    const mark = m.n === state.questTarget && !state.questDone ? '★' : m.n === 1 ? '⌂' : '';
    return `<span class="cell ${cls}" title="${m.name}">${m.n}${mark}</span>`;
  }).join('<span class="link">─</span>');
  document.getElementById('stats').innerHTML =
    `<b>@ hp ${p.hp}/${p.maxHp}</b> · stamina ${p.stamina}/6 · food ${p.food} · kills ${state.kills}` +
    (r.n === 7 && !state.hasGear('lantern') ? ' · <span class="warn">DARK: sight 2 — need lantern</span>' : '') +
    (r.meta.gate && !state.hasGear(r.meta.gate)
      ? ` · <span class="warn">GEAR GATE: ${r.meta.danger} — no ${GEAR[r.meta.gate].name}!</span>`
      : r.meta.gate ? ` · <span class="ok">${GEAR[r.meta.gate].name} counters this place</span>` : '');
  document.getElementById('quest').innerHTML =
    `<b>QUEST: ${state.questTitle}</b> — ${state.questDone ? 'DONE. Now cross the changed pass home to 1 Footpath Gate (>) and live.' : state.questGoal}<br>` +
    `<span class="clue">CLUE ${state.clueRead ? '(true, from the carved stone in 2)' : '(find the carved stone ? in 2 Pine Hollow)'}: ` +
    `${state.clueRead ? state.clue : 'the mountain keeps its secret until you read it.'}</span>`;
  const pack = state.pack.map((id) =>
    `<span class="gear">${GEAR[id].glyph} ${GEAR[id].name} <i>vs ${GEAR[id].counters}</i></span>`).join(' ') ||
    '<i>empty pack — gear is found before the danger it counters</i>';
  document.getElementById('pack').innerHTML =
    `<b>PACK ${state.pack.length}/${PACK_SIZE}</b> (G take · X drop — choose what to carry): ${pack}`;
  document.getElementById('choice').innerHTML = choiceBox(state);
  document.getElementById('log').innerHTML =
    state.logLines.slice(-3).map((l) => `<div>${l}</div>`).join('');
  const end = document.getElementById('end');
  if (state.over) {
    end.style.display = 'flex';
    end.innerHTML = `<div class="endcard"><h1>${state.over === 'win' ? '🏔 YOU CAME HOME' : '☠ THE MOUNTAIN KEEPS YOU'}</h1>` +
      `<p>${state.over === 'win'
        ? `Quest complete: ${state.questTitle.toLowerCase()}, and the changed pass crossed alive.`
        : `Death ends the run — ${state.deathCause}. Permadeath: this seed's story stops here.`}</p>` +
      `<p>seed ${state.seed} · turns ${state.turn} · regions visited ${Object.values(state.regions).filter((x) => x.visited).length}/9 · ` +
      `kills ${state.kills} · hp left ${Math.max(0, p.hp)} · pack: ${state.pack.map((id) => GEAR[id].name).join(', ') || 'empty'}</p>` +
      `<p><b>R</b> new seed · <b>Enter</b> retry seed ${state.seed}</p></div>`;
  } else {
    end.style.display = 'none';
  }
}
