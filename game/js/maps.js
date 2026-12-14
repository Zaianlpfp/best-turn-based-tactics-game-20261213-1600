/* maps.js — the three floodgate battles of the campaign.
   Terrain key:  . plaza   C crates (cover)   S sandbags (cover)
                 H high platform   ~ flood water   = bridge
                 G floodgate   # warehouse (impassable)
   Each map lists flood batches: when the tide rises, the next batch of
   low tiles goes under water and the board itself changes shape. */
window.TB = window.TB || {};

TB.COLS = 11;
TB.ROWS = 8;

TB.TERRAIN = {
  ".": { label: "Plaza", cost: 1, def: 0, cover: 0, rangeBonus: 0 },
  "C": { label: "Crates — cover", cost: 2, def: 2, cover: 20, rangeBonus: 0 },
  "S": { label: "Sandbags — cover", cost: 2, def: 2, cover: 20, rangeBonus: 0 },
  "H": { label: "High platform", cost: 2, def: 1, cover: 0, rangeBonus: 1 },
  "~": { label: "Flood water — Wet!", cost: 3, def: -1, cover: 0, rangeBonus: 0 },
  "=": { label: "Bridge", cost: 1, def: 0, cover: 0, rangeBonus: 0 },
  "G": { label: "Floodgate", cost: 1, def: 2, cover: 10, rangeBonus: 0 },
  "#": { label: "Warehouse", cost: 99, def: 0, cover: 0, rangeBonus: 0 },
};

TB.MAPS = [
  {
    id: "gatehouse-yard",
    title: "1 · GATEHOUSE YARD",
    objective: "ROUT the tide-raiders",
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
    enemies: [["raider", 9, 3, "BRAG"], ["raider", 9, 5, "MOSS"], ["slinger", 10, 1, "PIP"], ["sapper", 8, 4, "OTTO"], ["diver", 7, 6, "EEL"]],
    citizens: [],
    reinforcements: [],
    flood: [
      [[6, 0], [6, 1], [6, 2], [6, 5], [6, 6], [6, 7]],
      [[5, 1], [5, 3], [5, 4], [5, 6], [8, 2], [8, 5]],
      [[4, 2], [4, 5], [3, 3], [3, 4], [8, 0], [8, 7]],
      [[2, 1], [2, 6], [1, 4], [9, 2], [9, 6]],
    ],
    intro: "Raiders rode the channel in. Shove them back into it — then let Ivo light the water up.",
  },
  {
    id: "hold-the-floodgate",
    title: "2 · HOLD THE FLOODGATE",
    objective: "HOLD the gate 6 rounds",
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
    enemies: [["raider", 1, 3, "BRAG"], ["raider", 1, 5, "HULK"], ["slinger", 0, 1, "PIP"], ["sapper", 2, 4, "OTTO"], ["diver", 8, 6, "EEL"]],
    citizens: [],
    reinforcements: [{ round: 3, units: [["raider", 0, 3, "REIN"], ["slinger", 0, 6, "WREN"]] }],
    flood: [
      [[7, 0], [7, 1], [7, 2], [7, 5], [7, 6], [7, 7]],
      [[6, 1], [6, 3], [6, 4], [6, 6], [9, 2], [9, 5]],
      [[5, 2], [5, 5], [4, 3], [4, 4], [9, 0], [9, 7]],
      [[3, 1], [3, 6], [2, 3], [2, 5]],
    ],
    intro: "Six rounds until the storm bell. Pell can slam the gate to buy dry ground — use it before the yard drowns.",
  },
  {
    id: "lowmarket-rescue",
    title: "3 · LOWMARKET RESCUE",
    objective: "RESCUE 3 citizens",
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
    enemies: [["boss", 9, 2, "VEX"], ["raider", 8, 3, "BRAG"], ["slinger", 10, 0, "PIP"], ["diver", 4, 6, "EEL"], ["sapper", 7, 5, "OTTO"], ["raider", 6, 4, "MOSS"]],
    citizens: [[2, 5, "ANA"], [8, 4, "BEN"], [5, 2, "CY"]],
    reinforcements: [{ round: 4, units: [["diver", 10, 6, "FIN"]] }],
    flood: [
      [[0, 6], [3, 5], [6, 5], [7, 6], [10, 5], [5, 6]],
      [[0, 5], [3, 4], [5, 4], [6, 6], [9, 5], [2, 6]],
      [[1, 3], [4, 3], [6, 3], [8, 5], [3, 6]],
      [[2, 2], [5, 3], [7, 4], [9, 4]],
    ],
    intro: "The market is going under and three citizens are stranded. Reach them, keep them dry, and mind Captain Vex — he calls the tide early.",
  },
];
