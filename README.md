# Emberfall Tactics — Hold the Last Bridge

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Zaianlpfp/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Zaianlpfp/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game in a single static HTML file. Command a
five-hero warband — knight, archer, mage, cleric, rider — against brutes,
stalkers and shamans across three hand-built battlefields.

**Play:** open [`game/index.html`](./game/index.html) in any browser. No
server, no build step, zero network requests.

![The Last Bridge](screenshots/shot-1.png)
![Emberwood Ambush](screenshots/shot-2.png)
![Village of Ash](screenshots/shot-3.png)

## Why every tile is a decision

- **Terrain costs** — forest and hills cost 2 movement, rivers 3, rock is
  impassable; Dijkstra pathfinding over a 12×8 grid.
- **Cover & height** — forest/village grant +2 defence, hills extend attack
  range (the archer gains +2 from high ground).
- **Zone of control** — stepping beside an enemy ends your movement, so
  screens and chokepoints actually hold.
- **Flanking & counterattacks** — attacking with an ally adjacent to the
  target adds +2 damage (stalker +4); defenders strike back at 70%.
  Red target rings show the exact damage forecast before you commit.
- **Eight classes, eight abilities** — Shieldwall, Long Shot, Ember splash,
  Mend, Charge, Crush, Flank Master, Hex.
- **Utility-scored AI** — enemies weigh damage, kills, cover, counterattack
  risk and soft-target hunting (your cleric and mage are priority prey).
  Three difficulties from blundering Squire to ruthless Warlord.
- **Quality of life** — undo move, war chronicle log, roster with HP bars,
  terrain legend, victory/defeat debrief.

## Dossier

`node main.ts` (Node 22+, no dependencies) regenerates `dossier.json`,
including a deterministic seeded AI-vs-AI balance simulation over all three
maps using the same rules engine as the browser game.

## Entry

Built for the [make.fun best-turn-based-tactics-game bounty](https://make.fun/bounties/best-turn-based-tactics-game-20261213-1600).
MIT licensed.
