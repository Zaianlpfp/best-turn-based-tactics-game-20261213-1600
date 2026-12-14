# TIDEBOUND COMMAND — Hold the Floodgates

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Zaianlpfp/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Zaianlpfp/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Turn-based tactics in a drowning city. Five floodgate wardens — Gatewarden,
Stormcaller, Tide Medic, Harpooner, Gatekeeper — hold the gates against
tide-raiders while the sea itself rewrites the board: **every two rounds the
tide rises, new tiles flood, and anyone caught standing there gets Wet.**
Shove raiders into the water, drag them off cover with a harpoon, then let
lightning arc through every soaked foe at once.

**Play:** open [`game/index.html`](./game/index.html) in any browser. No
server, no build step, zero network requests.

![Wet + Lightning forecast](screenshots/shot-1.png)
![Chain Lightning arcs](screenshots/shot-2.png)
![Lowmarket Rescue vs Captain Vex](screenshots/shot-3.png)
![Victory at the floodgate](screenshots/shot-4.png)

## Why every tile is a decision

- **The tide is a timer you can see** — flood batches claim low tiles every
  2 rounds (Pell can slam the gate to delay it); dry ground literally
  shrinks, and Captain Vex calls the surge early every third round.
- **Wet + Lightning combo** — units in flood water are Wet; Ivo's lightning
  deals +6 to Wet targets and Chain Lightning arcs to every adjacent Wet
  raider. Mara's Bulwark Push and Rook's Harpoon Pull exist to set it up.
- **Permanent turn-order strip** — initiative order for every unit, active
  warden highlighted, spent units dimmed, HP and Wet state at a glance.
- **Exact combat forecast** — hit %, damage, HP after, counterattack, KILL
  label, and the reasons in plain words: "Cover −20% hit", "High ground
  +1 range", "Wet + Lightning = +6". Misses explain themselves on the
  board: "MISS — cover!"
- **Readable board** — big tiles, a different silhouette and colour per
  class, name plates and HP bars, move range as thick blue outlines with a
  path arrow (never a wash over the board), red brackets with forecast
  labels on attackable raiders.
- **Enemy intent telegraphs** — dashed arrows and badges show who each
  raider hunts; ☠ means the hit would be lethal. The AI hunts your Medic
  and Stormcaller, keeps cover, and Flood Divers seek water while everyone
  else avoids ending a turn Wet.
- **Three objectives** — rout the raiders in the Gatehouse Yard, hold the
  floodgate for 6 rounds, then rescue 3 stranded citizens in Lowmarket.
  Reinforcements, morale, undo move, three difficulties, star-rated
  victory debriefs.
- **Controls** — mouse, or keyboard: Tab cycles wardens, 1–5 select,
  A arms the ★ ability, Enter confirms, E ends turn, U undo, Esc cancels,
  M mute. Synthesized WebAudio feedback, no audio files.

## Source layout

One job per file under `game/`: `js/unit-data.js` (classes),
`js/maps.js` (battles + flood batches), `js/board-rules.js` (movement,
tide, push/pull, objectives), `js/combat-forecast.js` (forecast +
resolution + abilities), `js/enemy-ai.js` (planning + intent),
`js/render-board.js` (terrain + overlays), `js/render-units.js`
(characters, turn-order strip, forecast card), `js/input-orders.js`,
`js/audio.js`, `js/main.js` (flow + screenshot poses).

## Dossier

`node main.ts` (Node 22+, no dependencies) regenerates `dossier.json`,
including a deterministic seeded AI-vs-AI balance simulation over all three
maps using the same rules as the browser game — tide, Wet combo and cover
included.

## Entry

Built for the [make.fun best-turn-based-tactics-game bounty](https://make.fun/bounties/best-turn-based-tactics-game-20261213-1600).
MIT licensed.
