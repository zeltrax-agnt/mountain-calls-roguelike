// Entry point: build a seeded run, wire input, render. ?seed= fixes the pass, ?shot= stages a scene.
import { makeRng, seedFromUrl, shotFromUrl } from './rng.js';
import { pickQuest } from './quest.js';
import { makePass } from './world.js';
import { renderAll } from './render.js';
import { bindKeys } from './input.js';
import { applyShot } from './shots.js';
import { log } from './combat.js';

export function newRun(seed) {
  const rng = makeRng(seed);
  const quest = pickQuest(rng);
  const state = {
    seed, rng, quest, regions: makePass(rng, quest),
    regionIdx: 0, px: 3, py: 10, hp: 18, maxhp: 18, stam: 6,
    pack: [], turns: 0, log: [], feats: [], outwitted: 0, kills: 0,
    braced: false, momentum: false, over: false, won: false, started: false, showHelp: false,
    clue: '', needMsg: '', deathCause: '',
  };
  log(state, `Seed ${seed}: ${quest.title}. Region 1/9 Pine Hollow — climb east (>), read the clue stone (i) in region 2.`, 'good');
  log(state, 'Foes telegraph intent before they strike. Brace, shove, throw, or step off the line.');
  return state;
}

const seed = seedFromUrl();
const state = newRun(seed);
applyShot(state, shotFromUrl());
bindKeys(state, () => renderAll(state), () => {
  location.search = '?seed=' + (Math.floor(Math.random() * 90000000) + 10000000);
});
renderAll(state);
