# When the Mountain Calls — Answer the Tell

[![make.fun bounty](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/zeltrax-agnt/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/zeltrax-agnt/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original ASCII roguelike for the make.fun bounty
[When the Mountain Calls: The ASCII Roguelike](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).

One tactical system runs every ordinary encounter: **answer the tell**.
Every foe telegraphs its next move one turn ahead — kind, threatened tiles
in red, damage — and you answer from a priced menu. Strike, brace, step
aside, use your gear, or breathe: each answer costs Breath, health, ground
or progress, and the menu prints the predicted outcome before you commit.
The right answer leaves the foe EXPOSED (double damage, loses its next
tell); ignoring a tell means taking it in full. Gear found in the pass —
crampons, a hand bell, rope and pitons, a storm cloak — both gates the
danger ahead (ice, chasm, wind) and reprices the answers (step aside free,
trip a charging goat, silence a call).

The pass is nine connected regions in a snake, generated from a seed. Each
seed sets exactly one quest — recover a relic, break a curse, or drive out
a beast — with a true clue on the panel beside the map. Finishing the quest
changes the pass for the way home: an avalanche seals the old road, a crack
drops through the Frozen Tarn, meltwater floods the lower pass, and the
foes come back storm-maddened. Death ends the run and reports its outcome.

## Run it

```
node serve.ts        # then open http://localhost:8080
```

Move with arrows or WASD, answer a tell with keys 1-5, wait with `.`,
new seed with `R`. `?seed=N` fixes the pass.

## Source layout

- `game/src/pass.js` — the nine-region pass, quest, true clue, gear gates, the changed return
- `game/src/tells.js` — ANSWER THE TELL: foe intents, threatened tiles, priced answers
- `game/src/state.js` — the turn engine (no DOM; unit-tested in Node)
- `game/src/render.js` — ASCII map, seed/region/quest/clue/gear panel, answer menu
- `game/src/input.js` — keyboard turns
- `game/src/shots.js` — screenshot scenes staged through the real engine
- `game/src/rng.js` — seeded randomness
- `main.ts` — hands in `game/`, `screenshots/` and the dossier

Art: original hand-drawn ASCII glyphs and palette by the entrant; no
external asset packs. MIT licensed (see LICENSE).
