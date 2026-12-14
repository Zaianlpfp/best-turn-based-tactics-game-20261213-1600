# GLOWCAP COMMAND — Giant Mushrooms vs the Rotmaw

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Zaianlpfp/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Zaianlpfp/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Turn-based tactics in a bioluminescent grove. Five giant glowcap mushrooms
— Shieldcap, Sparkcap, Honeycap, Tendril Lancer, Mothercap — defend the
Mother Tree against the Rotmaw Queen's crystal beetles while the grove
itself fights beside them: **every two rounds the spore creep spreads
glowing mycelium to new tiles.** Beetles caught in it are **SPORED**;
glowcaps rooted in it **GROW bigger** and hit harder through the root
network. Shove beetles into the spore bed, drag them off cover with
tendrils, then let bloomshock arc through every spored foe at once — and
spored beetles that die **BLOOM** into new mycelium, so the network grows
where you win.

**Play:** open [`game/index.html`](./game/index.html) in any browser. No
server, no build step, zero network requests.

![SPORED + Bloomshock forecast](screenshots/shot-1.png)
![Bloomshock arcs through spored beetles](screenshots/shot-2.png)
![Sproutling Rescue vs the Rotmaw Queen](screenshots/shot-3.png)
![Victory at the Mother Tree](screenshots/shot-4.png)

## Why every tile is a decision

- **The spore creep is a timer you can see** — mycelium claims new tiles
  every 2 rounds (Uma's Mother Pulse delays it and grows the whole squad);
  the board literally changes shape, and the Rotmaw Queen calls the rot
  early every third round.
- **SPORED + Bloomshock combo** — beetles in mycelium are SPORED; Lux's
  bloomshock deals +6 to SPORED targets and arcs to every adjacent SPORED
  beetle. Bryn's Cap Slam and Thorn's Tendril Drag exist to set it up.
- **GROWTH + root network** — glowcaps standing in mycelium grow a size
  each round (visibly bigger caps, +1 atk per size, shrink when hit hard)
  and get +2 damage from the root network, drawn as glowing lines between
  rooted glowcaps. Pia's Honey & Grow feeds an ally bigger on the spot.
- **BLOOM** — a SPORED beetle that dies bursts into a new mushroom: its
  tile becomes mycelium and neighbours get dusted. Winning literally
  expands your network.
- **Permanent turn-order strip** — initiative order for every unit, active
  glowcap highlighted, spent units dimmed, HP, SPORED and GROWN state at a
  glance.
- **Exact combat forecast** — hit %, damage, HP after, counterattack, KILL
  label, and the reasons in plain words: "Cover −20% hit", "SPORED +
  Bloomshock = +6", "GROWN ×2 +2", "Root network +2". Misses explain
  themselves on the board: "MISS — cover!"
- **Readable board** — big tiles, giant spotted caps vs crystal-shelled
  beetles (no shared silhouettes), name plates and HP bars, move range as
  thick cyan outlines with a path arrow (never a wash over the board),
  red brackets with forecast labels on attackable beetles.
- **Enemy intent telegraphs** — dashed arrows and badges show who each
  beetle hunts; ☠ means the hit would be lethal. The AI hunts your
  Honeycap and Sparkcap, keeps cover, and Spore Skitters seek mycelium
  while everyone else avoids ending a turn SPORED.
- **Three objectives** — rout the beetles in the Glowcap Grove, hold the
  Mother Tree for 6 rounds, then rescue 3 stranded sproutlings. Reinforcements,
  bloom meter, undo move, three difficulties, star-rated victory debriefs.
- **Controls** — mouse, or keyboard: Tab cycles glowcaps, 1–5 select,
  A arms the ★ ability, Enter confirms, E ends turn, U undo, Esc cancels,
  M mute. Synthesized WebAudio feedback, no audio files.

## Source layout

One job per file under `game/`: `js/unit-data.js` (classes),
`js/maps.js` (battles + spore-creep batches), `js/board-rules.js`
(movement, creep, growth, push/pull, objectives),
`js/combat-forecast.js` (forecast + resolution + abilities + bloom),
`js/enemy-ai.js` (planning + intent), `js/render-board.js` (terrain,
mycelium, root-network lines, overlays), `js/render-units.js`
(characters, turn-order strip, forecast card), `js/input-orders.js`,
`js/audio.js`, `js/main.js` (flow + screenshot poses).

## Dossier

`node main.ts` (Node 22+, no dependencies) regenerates `dossier.json`,
including a deterministic seeded AI-vs-AI balance simulation over all three
maps using the same rules as the browser game — spore creep, SPORED combo,
growth, root network, bloom and cover included.

## Entry

Built for the [make.fun best-turn-based-tactics-game bounty](https://make.fun/bounties/best-turn-based-tactics-game-20261213-1600).
MIT licensed.
