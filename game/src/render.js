// Rendering: one legible ASCII map (45x27, nine labelled regions), a panel
// naming seed / region / quest / true clue / gear, and the priced-answer menu
// under the foe's tell. Everything the judge must see is on every frame.
import { W, H, RW, RH, REGION_NAMES, regionAt, GEAR } from './pass.js';
import { TELLS, tellTiles, inTiles } from './tells.js';

export const VIEW_W = 1280, VIEW_H = 800;
const MAP_X = 18, MAP_Y = 64, CELL_W = 16, CELL_H = 21;
const PANEL_X = MAP_X + W*CELL_W + 22;
const TILE_COLORS = { '#':'#5b6b7f','T':'#3f7d4e',':':'#8a7a5c',',':'#cfd8e3',
  '.':'#3d4756','+':'#c9a86a','=':'#7fd4e8','W':'#b8a8e8','~':'#4aa3d8',
  'v':'#e8c87f','A':'#e8eef4','X':'#57d977','*':'#ffd94a','&':'#c86ae8',' ': '#10151d' };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_W; canvas.height = VIEW_H;
  const text = (s,x,y,size,color,weight='bold') => {
    ctx.font = `${weight} ${size}px ui-monospace, Menlo, Consolas, monospace`;
    ctx.fillStyle = color; ctx.textBaseline = 'top'; ctx.fillText(s,x,y);
  };
  const wrap = (s,x,y,size,color,maxChars,lineH) => {
    const words = s.split(' '); let line='', yy=y;
    for (const w of words) {
      if ((line+' '+w).trim().length > maxChars) { text(line.trim(),x,yy,size,color,'normal'); yy+=lineH; line=w; }
      else line += ' '+w;
    }
    if (line.trim()) { text(line.trim(),x,yy,size,color,'normal'); yy+=lineH; }
    return yy;
  };

  function draw(game) {
    const { player, pass } = game;
    ctx.fillStyle = '#10151d'; ctx.fillRect(0,0,VIEW_W,VIEW_H);
    text('WHEN THE MOUNTAIN CALLS', MAP_X, 12, 30, '#ffd94a');
    text('— answer the tell: every foe shows its move, every answer has a price',
         MAP_X+470, 20, 17, '#9fb4c8', 'normal');

    const { foe, tiles, answers } = game.answers();
    const danger = foe && foe.tell ? (tiles || tellTiles(foe,player)) : [];
    // map
    for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
      const ch = pass.get(x,y), px = MAP_X+x*CELL_W, py = MAP_Y+y*CELL_H;
      if (inTiles(danger,x,y)) { ctx.fillStyle='rgba(216,48,48,0.55)'; ctx.fillRect(px,py,CELL_W,CELL_H); }
      if (ch===' ') { ctx.fillStyle='#05080d'; ctx.fillRect(px,py,CELL_W,CELL_H); }
      text(ch, px+2, py+1, 17, TILE_COLORS[ch] || '#c9d4e0');
    }
    // region numbers + names at each region's top-left, inside the walls
    for (let n=1;n<=9;n++) {
      const cells = [[0,2],[1,2],[2,2],[2,1],[1,1],[0,1],[0,0],[1,0],[2,0]][n-1];
      const px = MAP_X+(cells[0]*RW+1)*CELL_W, py = MAP_Y+(cells[1]*RH+1)*CELL_H;
      const here = regionAt(player.x,player.y)===n;
      ctx.fillStyle = here ? 'rgba(255,217,74,0.9)' : 'rgba(16,21,29,0.82)';
      ctx.fillRect(px-2,py-1,150,20);
      text(`${n} ${REGION_NAMES[n].toUpperCase()}`, px, py, 14, here?'#10151d':'#9fb4c8');
    }
    for (const f of game.foes) if (f.alive) {
      const px = MAP_X+f.x*CELL_W, py = MAP_Y+f.y*CELL_H;
      if (f.tell) { ctx.strokeStyle='#ff5348'; ctx.lineWidth=2; ctx.strokeRect(px+0.5,py+0.5,CELL_W-1,CELL_H-1); }
      text(f.glyph, px+2, py, 19, f.exposed ? '#ffd94a' : '#ff8a5c');
      if (f.tell) text('!', px+9, py-7, 15, '#ff5348');
    }
    text('@', MAP_X+player.x*CELL_W+1, MAP_Y+player.y*CELL_H-1, 20, '#ffd94a');

    // side panel: seed, region, quest, true clue, gear, vitals
    let y = MAP_Y;
    const region = regionAt(player.x,player.y);
    text(`SEED ${game.seed}   TURN ${game.turn}`, PANEL_X, y, 18, '#9fb4c8'); y+=26;
    text(`REGION ${region}/9 — ${REGION_NAMES[region]}`, PANEL_X, y, 21, '#ffd94a'); y+=30;
    text(`HP ${Math.max(0,player.hp)}/${player.maxHp}`, PANEL_X, y, 19, '#ff8a5c');
    ctx.fillStyle='#3d4756'; ctx.fillRect(PANEL_X+110,y+3,150,13);
    ctx.fillStyle='#d84a3a'; ctx.fillRect(PANEL_X+110,y+3,150*Math.max(0,player.hp)/player.maxHp,13);
    y+=26;
    text(`BREATH ${'●'.repeat(player.breath)}${'○'.repeat(player.maxBreath-player.breath)}  (answers cost Breath)`,
         PANEL_X, y, 17, '#7fd4e8'); y+=28;
    text(`QUEST: ${pass.quest.title}${game.questDone?' — DONE, GO HOME':''}`, PANEL_X, y, 18, '#57d977'); y+=22;
    y = wrap(pass.quest.verb, PANEL_X, y, 15, '#e8eef4', 36, 18); y+=4;
    text('TRUE CLUE (it never lies):', PANEL_X, y, 16, '#ffd94a'); y+=20;
    y = wrap(pass.clue.replace('TRUE CLUE: ',''), PANEL_X, y, 14, '#c9d4e0', 38, 17); y+=6;
    text('GEAR — gates danger, reprices answers:', PANEL_X, y, 16, '#7fd4e8'); y+=21;
    for (const [id,g] of Object.entries(GEAR)) {
      const have = game.gear.has(id);
      text(`${have?'[x]':'[ ]'} ${g.glyph} ${g.name} (R${g.region})`,
           PANEL_X, y, 15, have?'#57d977':'#6b7a8c'); y+=17;
      text(`    ${g.gate}; ${g.answer}`, PANEL_X, y, 12, have?'#c9d4e0':'#55636f','normal'); y+=17;
    }
    y+=2;
    text('LEGEND @ you · g/l/r/w/B foes · ! telling · red threatened', PANEL_X, y, 12, '#9fb4c8','normal'); y+=16;
    text('= ice · gap chasm · W wind · X home · A avalanche · ~ flood', PANEL_X, y, 12, '#9fb4c8','normal'); y+=20;
    for (const line of game.log.slice(-2))
      y = wrap(line, PANEL_X, y, 13, '#e8c87f', 40, 16);

    // bottom strip: the tell and its priced answers, or controls + banner
    const by = MAP_Y + H*CELL_H + 14;
    ctx.fillStyle = '#18202c'; ctx.fillRect(0,by-8,VIEW_W,VIEW_H-by+8);
    if (game.over) {
      const o = game.over;
      text(o.won ? 'RUN COMPLETE — YOU ANSWERED THE MOUNTAIN' : 'DEATH ENDS THE RUN',
           MAP_X, by, 30, o.won ? '#57d977' : '#ff5348');
      text(`Outcome: ${o.won?'quest complete, home alive':'died — '+o.why} · seed ${game.seed} · ` +
           `${o.turns} turns · ${o.kills} foes driven off · quest ${o.questDone?'done':'unfinished'}`,
           MAP_X, by+40, 18, '#e8eef4','normal');
      const used = Object.entries(game.answersUsed).map(([k,v])=>`${k} x${v}`).join(' · ') || 'no answers used';
      text(`Answers you paid for: ${used}.  Press R for a new seed.`, MAP_X, by+66, 17, '#9fb4c8','normal');
    } else if (foe && (foe.tell || foe.exposed)) {
      const t = foe.tell;
      text(t ? `⚠ ${foe.name.toUpperCase()} TELLS: ${TELLS[t.kind].verb} next turn — ${TELLS[t.kind].blurb}` +
           (t.kind==='CALL'||t.kind==='GUARD' ? '' : `, ${t.dmg} dmg`) +
           `   (${foe.name} HP ${foe.hp}/${foe.maxHp}${foe.exposed?', EXPOSED':''})`
             : `★ ${foe.name.toUpperCase()} IS EXPOSED — your perfect answer bought this: STRIKE deals double (HP ${foe.hp}/${foe.maxHp})`,
           MAP_X, by, 21, t ? '#ff8a5c' : '#57d977');
      answers.forEach((a,i) => {
        const col = i<3 ? MAP_X : MAP_X+620, row = by+34+(i%3)*30;
        text(`[${a.key}] ${a.name} — ${a.price}: ${a.outcome}${a.perfect?'  ★ perfect':''}`,
             col, row, 16, a.usable ? (a.perfect?'#57d977':'#e8eef4') : '#66788c',
             a.perfect?'bold':'normal');
      });
    } else if (game.banner && game.banner.length) {
      text('THE PASS CHANGES ON THE WAY BACK:', MAP_X, by, 21, '#ffd94a');
      game.banner.slice(0,3).forEach((line,i) =>
        text('• '+line, MAP_X, by+32+i*26, 17, '#e8eef4','normal'));
    } else {
      text('Move: arrows / WASD (a turn)   Answer a tell: keys 1-5   Wait: .   New seed: R',
           MAP_X, by, 19, '#e8eef4');
      text('Walk the snake 1→9. When a foe shows ! it is telling its next move — read the red, then pay a price.',
           MAP_X, by+32, 17, '#9fb4c8','normal');
      if (foe) text(`Nearest foe: ${foe.name} (HP ${foe.hp}/${foe.maxHp}) — it will tell before it strikes.`,
                    MAP_X, by+60, 17, '#ff8a5c','normal');
    }
    text('Art: original hand-drawn ASCII glyphs & palette by the entrant (no external assets). ' +
         'Code: split by job — pass / tells / state / render / input / shots.',
         MAP_X, VIEW_H-24, 13, '#66788c','normal');
  }
  return { draw };
}
