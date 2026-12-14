/* unit-data.js — every class in Tidebound Command, in one table.
   Heroes are the five floodgate wardens; enemies are the tide-raiders who
   ride the flood in. Silhouette + colour + icon letter are part of the
   data so the renderer can keep every class readable at a glance. */
window.TB = window.TB || {};

TB.CLASSES = {
  /* ---- the five wardens (player) ---- */
  warden: {
    name: "Gatewarden", icon: "W", color: "#12b5a5", dark: "#0a6e64",
    hp: 30, move: 4, atk: 9, def: 5, range: [1, 1], speed: 5,
    ability: "Bulwark Push", abilityCd: 2, abilityRange: [1, 1],
    abilityText: "Shove an adjacent enemy 2 tiles. Into water: +4 dmg and Wet.",
    blurb: "Shield of the gate. Shoves raiders into the flood.",
  },
  storm: {
    name: "Stormcaller", icon: "S", color: "#8b5cf6", dark: "#5b21b6",
    hp: 17, move: 4, atk: 10, def: 1, range: [1, 3], speed: 8,
    ability: "Chain Lightning", abilityCd: 3, abilityRange: [1, 3],
    abilityText: "Zap a target; +6 if Wet, then arcs to every adjacent Wet foe.",
    blurb: "Lightning loves a soaked target. Soak them first.",
  },
  medic: {
    name: "Tide Medic", icon: "+", color: "#22c55e", dark: "#15803d",
    hp: 20, move: 5, atk: 6, def: 2, range: [1, 2], speed: 7,
    ability: "Mend & Dry", abilityCd: 2, abilityRange: [0, 3],
    abilityText: "Heal an ally 11 HP and dry them (removes Wet).",
    blurb: "Keeps wardens standing — and dry.",
  },
  harpoon: {
    name: "Harpooner", icon: "H", color: "#f97316", dark: "#c2410c",
    hp: 22, move: 5, atk: 9, def: 2, range: [2, 4], speed: 9,
    ability: "Harpoon Pull", abilityCd: 3, abilityRange: [2, 4],
    abilityText: "Drag an enemy 2 tiles toward you — ideally off dry land.",
    blurb: "Long reach. Pulls raiders off cover into the current.",
  },
  keeper: {
    name: "Gatekeeper", icon: "K", color: "#eab308", dark: "#a16207",
    hp: 24, move: 4, atk: 8, def: 3, range: [1, 2], speed: 6,
    ability: "Close the Gate", abilityCd: 4, abilityRange: [0, 0],
    abilityText: "Slam the floodgate: tide delayed 2 rounds, all allies dried.",
    blurb: "Works the great wheel. Buys the city dry ground.",
  },
  /* ---- the tide-raiders (enemy) ---- */
  raider: {
    name: "Raider", icon: "R", color: "#ef4444", dark: "#991b1b",
    hp: 24, move: 4, atk: 9, def: 3, range: [1, 1], speed: 6,
    ability: "Boarding Axe", abilityCd: 0, abilityRange: [1, 1],
    abilityText: "Heavy melee. Pushes through cover (ignores 2 defence).",
    blurb: "Axe first, questions never.",
  },
  slinger: {
    name: "Slinger", icon: "G", color: "#ec4899", dark: "#9d174d",
    hp: 16, move: 5, atk: 8, def: 1, range: [2, 3], speed: 10,
    ability: "Tar Pot", abilityCd: 0, abilityRange: [2, 3],
    abilityText: "Ranged stones; loves high ground and cover.",
    blurb: "Fast, fragile, always on a rooftop.",
  },
  sapper: {
    name: "Sapper", icon: "P", color: "#a16207", dark: "#713f12",
    hp: 20, move: 4, atk: 7, def: 2, range: [1, 1], speed: 5,
    ability: "Powder Keg", abilityCd: 0, abilityRange: [1, 1],
    abilityText: "Hits shove you 1 tile — toward the water, if he can.",
    blurb: "Carries a keg and bad intentions.",
  },
  diver: {
    name: "Flood Diver", icon: "D", color: "#0ea5e9", dark: "#075985",
    hp: 19, move: 6, atk: 9, def: 2, range: [1, 1], speed: 11,
    ability: "Current Rider", abilityCd: 0, abilityRange: [1, 1],
    abilityText: "Immune to Wet; +3 atk standing in water; swims cheaply.",
    blurb: "The flood is his road. Dry land slows him down.",
  },
  boss: {
    name: "Captain Vex", icon: "V", color: "#7c2d12", dark: "#431407",
    hp: 46, move: 4, atk: 12, def: 4, range: [1, 2], speed: 7,
    ability: "Surge Call", abilityCd: 0, abilityRange: [1, 2],
    abilityText: "Every 3rd round he calls the tide in early.",
    blurb: "He does not fear the flood. He schedules it.",
  },
  citizen: {
    name: "Citizen", icon: "c", color: "#f8fafc", dark: "#64748b",
    hp: 12, move: 0, atk: 0, def: 0, range: [0, 0], speed: 1,
    ability: "Wait for rescue", abilityCd: 0, abilityRange: [0, 0],
    abilityText: "End a warden's move beside a citizen to rescue them.",
    blurb: "Stranded by the rising water.",
  },
};

TB.HERO_ROSTER = [
  { cls: "warden", name: "MARA" },
  { cls: "storm", name: "IVO" },
  { cls: "medic", name: "SANA" },
  { cls: "harpoon", name: "ROOK" },
  { cls: "keeper", name: "PELL" },
];

TB.classOf = function classOf(unit) { return TB.CLASSES[unit.cls]; };
TB.isHeroClass = function isHeroClass(cls) {
  return ["warden", "storm", "medic", "harpoon", "keeper"].indexOf(cls) >= 0;
};
