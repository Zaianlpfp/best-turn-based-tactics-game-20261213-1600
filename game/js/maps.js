/* maps.js — the three grove battles of the campaign.
   Terrain key:  . moss floor   C crystal cluster (cover)   S fern thicket (cover)
                 H high stump   ~ mycelium network   = root bridge
                 G Mother Tree   # ancient trunk (impassable)
   Each map lists spore-creep batches: every two rounds the glowing
   mycelium spreads to the next batch of tiles and the board changes shape. */
window.TB = window.TB || {};

TB.COLS = 11;
TB.ROWS = 8;

TB.TERRAIN = {
  ".": { label: "Moss floor", cost: 1, def: 0, cover: 0, rangeBonus: 0 },
  "C": { label: "Crystal cluster — cover", cost: 2, def: 2, cover: 20, rangeBonus: 0 },
  "S": { label: "Fern thicket — cover", cost: 2, def: 2, cover: 20, rangeBonus: 0 },
  "H": { label: "High stump", cost: 2, def: 1, cover: 0, rangeBonus: 1 },
  "~": { label: "Mycelium — SPORED!", cost: 3, def: -1, cover: 0, rangeBonus: 0 },
  "=": { label: "Root bridge", cost: 1, def: 0, cover: 0, rangeBonus: 0 },
  "G": { label: "Mother Tree", cost: 1, def: 2, cover: 10, rangeBonus: 0 },
  "#": { label: "Ancient trunk", cost: 99, def: 0, cover: 0, rangeBonus: 0 },
};

TB.MAPS = [
  {
    id: "glowcap-grove",
    title: "1 · GLOWCAP GROVE",
    objective: "ROUT the crystal beetles",
    objectiveKind: "rout",
    tideEvery: 2,
    grid: [
      ".H..C..~.C.",
      "....C..~.H.",
      "..C....~C..",
      ".C.....=..G",
      "....H..=...",
      "..S....~.C.",
      ".H...C.~...",
      "....C..~.H.",
    ],
    heroes: [["warden", 1, 3], ["storm", 0, 2], ["medic", 0, 5], ["harpoon", 1, 6], ["keeper", 2, 4]],
    enemies: [["raider", 9, 3, "KRAG"], ["raider", 9, 5, "VESK"], ["slinger", 10, 1, "SKIT"], ["sapper", 8, 4, "BORO"], ["diver", 7, 6, "MITE"]],
    citizens: [],
    reinforcements: [],
    flood: [
      [[6, 0], [6, 1], [6, 2], [6, 5], [6, 6], [6, 7]],
      [[5, 1], [5, 3], [5, 4], [5, 6], [8, 2], [8, 5]],
      [[4, 2], [4, 5], [3, 3], [3, 4], [8, 0], [8, 7]],
      [[2, 1], [2, 6], [1, 4], [9, 2], [9, 6]],
    ],
    intro: "Beetles gnawed into the grove. Shove them into the mycelium — then let Lux bloomshock the spores.",
  },
  {
    id: "hold-the-mother-tree",
    title: "2 · HOLD THE MOTHER TREE",
    objective: "HOLD the Mother Tree",
    objectiveKind: "hold",
    holdRounds: 6,
    tideEvery: 2,
    grid: [
      ".C...H..~C.",
      "...C....~.H",
      ".H..S...~..",
      "....C...==G",
      "..S.....==G",
      "....C.H.~..",
      ".C....S.~C.",
      "..H...C.~..",
    ],
    heroes: [["warden", 7, 3], ["storm", 6, 5], ["medic", 8, 4], ["harpoon", 6, 2], ["keeper", 7, 4]],
    enemies: [["raider", 1, 3, "KRAG"], ["raider", 1, 5, "GORG"], ["slinger", 0, 1, "SKIT"], ["sapper", 2, 4, "BORO"], ["diver", 8, 6, "MITE"]],
    citizens: [],
    reinforcements: [{ round: 3, units: [["raider", 0, 3, "ZORP"], ["slinger", 0, 6, "SKRA"]] }],
    flood: [
      [[7, 0], [7, 1], [7, 2], [7, 5], [7, 6], [7, 7]],
      [[6, 1], [6, 3], [6, 4], [6, 6], [9, 2], [9, 5]],
      [[5, 2], [5, 5], [4, 3], [4, 4], [9, 0], [9, 7]],
      [[3, 1], [3, 6], [2, 3], [2, 5]],
    ],
    intro: "Six rounds until the dawn spores. Uma can pulse the Mother Tree to grow the squad — use it before the rot spreads.",
  },
  {
    id: "sproutling-rescue",
    title: "3 · SPROUTLING RESCUE",
    objective: "RESCUE 3 sproutlings",
    objectiveKind: "rescue",
    rescueGoal: 3,
    tideEvery: 2,
    grid: [
      ".H..C...C.H",
      "..C...#....",
      ".S..H...C..",
      "....C..#...",
      "..H....C.S.",
      ".C..~~...C.",
      "~~..~~..~~.",
      "~~~~~~~~~~~",
    ],
    heroes: [["warden", 1, 4], ["storm", 0, 3], ["medic", 1, 5], ["harpoon", 2, 4], ["keeper", 0, 4]],
    enemies: [["boss", 9, 2, "ROTMAW"], ["raider", 8, 3, "KRAG"], ["slinger", 10, 0, "SKIT"], ["diver", 4, 6, "MITE"], ["sapper", 7, 5, "BORO"], ["raider", 6, 4, "VESK"]],
    citizens: [[2, 5, "BUD"], [8, 4, "FERN"], [5, 2, "PIP"]],
    reinforcements: [{ round: 4, units: [["diver", 10, 6, "MIPP"]] }],
    flood: [
      [[0, 6], [3, 5], [6, 5], [7, 6], [10, 5], [5, 6]],
      [[0, 5], [3, 4], [5, 4], [6, 6], [9, 5], [2, 6]],
      [[1, 3], [4, 3], [6, 3], [8, 5], [3, 6]],
      [[2, 2], [5, 3], [7, 4], [9, 4]],
    ],
    intro: "Three sproutlings are stranded in beetle country. Reach them, and mind the Rotmaw Queen — she calls the rot early.",
  },
];
