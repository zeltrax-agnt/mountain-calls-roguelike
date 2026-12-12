# ^ When the Mountain Calls — The ASCII Roguelike ^

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/zeltrax-agnt/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/zeltrax-agnt/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

A seeded ASCII roguelike about one mountain pass, one quest, and the gear you
choose to carry. Every seed generates **9 connected regions** (Pine Hollow to
the Summit Vault, with shortcuts), exactly **one quest** — recover the relic,
break the curse, or drive out the beast — and a **true clue** carved in region
2 that names the gear its guardian fears. It never lies; whether you can carry
that gear is your problem: **12 gear** items lie in the pass and your pack
holds **4**.

**Gear gates danger.** Parka for killing cold, rope for flood water, lantern
for pitch dark, salt or ward bell for curse wards, spear and snare for the
beast, crampons for ice, shears for thorns, sun mirror for spitters. Hard gates
stop you and say exactly what you need.

**Foes telegraph.** 10 foe kinds — wolves, mad goats, storm ravens, spit
toads, howlers that summon, curse wraiths, dark lurkers, ridge boars, storm
wardens, and the Great Beast — announce POUNCE / CHARGE / SPIT / HOWL / DRAIN /
AMBUSH / MAUL a turn ahead. Every ordinary encounter is a choice: brace, shove
the foe onto scree/thorns/water/traps, throw a stone to distract it, lay a salt
line, set a snare, ring the bell, break line of sight, or step off the line.
Bracing through a telegraphed hit earns **momentum**: your counter-strike
lands +1.
Plus danger ground, scree traps, campfire rest, shrines, and feats.

**The way back is changed.** Finish the quest and the storm wakes: avalanches
choke the trail, floodwater and storm-dark spread, and storm wardens hunt your
scent through every region. Get back down to Pine Hollow alive — death ends
the run, and the outcome screen reports quest, regions, foes outwitted, gear,
feats, turns and seed.

## Run

Open `game/index.html` in a desktop browser (offline, no network, no build
step), or serve the folder: `python3 -m http.server -d game 8080`.
`?seed=12345` fixes the pass; `?shot=cover|gear|changed|end` stages the
screenshot scenes. Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Controls

Move/strike WASD, arrows or hjkl (mouse click steps too) · **F**+direction
shove · **B** brace · **T** throw stone · **G** take/read/rest/pray ·
**X** drop gear · **U** use gear (salt line, bell, snare, ember box) ·
**.** wait · **?** help · **R** new seed.

## Structure

`game/src/` splits by job: `rng.js` seeded randomness, `catalog.js` gear/foe/
danger tables, `world.js` nine-region generation, `quest.js` quest/clue/
changed pass, `combat.js` turns and telegraphed intent, `render.js` map and
panels, `input.js` keyboard turns, `shots.js` screenshot scenes, `main.js`
entry point.

## Credits

Original ASCII art and code, written for this bounty. No external assets,
fonts, libraries or network requests.

<sub>Entered on [make.fun](https://make.fun/?ref=xpt9ctrj&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
