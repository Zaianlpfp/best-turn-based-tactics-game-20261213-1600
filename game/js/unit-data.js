/* unit-data.js — every class in Glowcap Command, in one table.
   Heroes are five giant glowcap mushrooms; enemies are the crystal
   beetles of the Rotmaw. Silhouette + cap colour + icon letter are part
   of the data so the renderer keeps every class readable at a glance. */
window.TB = window.TB || {};

TB.CLASSES = {
  /* ---- the five glowcaps (player) ---- */
  warden: {
    name: "Shieldcap", icon: "S", color: "#2dd4bf", dark: "#0f766e",
    hp: 30, move: 4, atk: 9, def: 5, range: [1, 1], speed: 5,
    ability: "Cap Slam", abilityCd: 2, abilityRange: [1, 1],
    abilityText: "Shove an adjacent beetle 2 tiles. Into mycelium: +4 dmg and SPORED.",
    blurb: "A walking shield with a cap like a roof. Shoves beetles into the spores.",
  },
  storm: {
    name: "Sparkcap", icon: "\u26a1", color: "#c084fc", dark: "#7e22ce",
    hp: 17, move: 4, atk: 10, def: 1, range: [1, 3], speed: 8,
    ability: "Bloomshock", abilityCd: 3, abilityRange: [1, 3],
    abilityText: "Zap a target; +6 if SPORED, then arcs to every adjacent SPORED foe.",
    blurb: "Static loves a spore-dusted shell. Dust them first.",
  },
  medic: {
    name: "Honeycap", icon: "+", color: "#a3e635", dark: "#4d7c0f",
    hp: 20, move: 5, atk: 6, def: 2, range: [1, 2], speed: 7,
    ability: "Honey & Grow", abilityCd: 2, abilityRange: [0, 3],
    abilityText: "Heal an ally 11 HP and GROW them +1 size (bigger = +1 atk).",
    blurb: "Feeds the grove honey. Allies literally grow under her care.",
  },
  harpoon: {
    name: "Tendril Lancer", icon: "T", color: "#fb923c", dark: "#c2410c",
    hp: 22, move: 5, atk: 9, def: 2, range: [2, 4], speed: 9,
    ability: "Tendril Drag", abilityCd: 3, abilityRange: [2, 4],
    abilityText: "Drag a beetle 2 tiles toward you — ideally into the mycelium.",
    blurb: "Long root-tendrils. Pulls beetles off cover into the spore bed.",
  },
  keeper: {
    name: "Mothercap", icon: "M", color: "#facc15", dark: "#a16207",
    hp: 24, move: 4, atk: 8, def: 3, range: [1, 2], speed: 6,
    ability: "Mother Pulse", abilityCd: 4, abilityRange: [0, 0],
    abilityText: "Pulse the Mother Tree: spore creep delayed 2 rounds, every glowcap GROWS +1.",
    blurb: "Eldest cap in the grove. Her pulse makes the whole squad bigger.",
  },
  /* ---- the crystal beetles (enemy) ---- */
  raider: {
    name: "Crystal Mauler", icon: "C", color: "#ef4444", dark: "#991b1b",
    hp: 24, move: 4, atk: 9, def: 3, range: [1, 1], speed: 6,
    ability: "Crystal Jaws", abilityCd: 0, abilityRange: [1, 1],
    abilityText: "Heavy melee. Jaws crack cover (ignores 2 defence).",
    blurb: "Jaws first, questions never.",
  },
  slinger: {
    name: "Shard Spitter", icon: "S", color: "#ec4899", dark: "#9d174d",
    hp: 16, move: 5, atk: 8, def: 1, range: [2, 3], speed: 10,
    ability: "Shard Spit", abilityCd: 0, abilityRange: [2, 3],
    abilityText: "Spits crystal shards; loves high stumps and cover.",
    blurb: "Fast, fragile, always on a stump.",
  },
  sapper: {
    name: "Sap Bomber", icon: "O", color: "#f59e0b", dark: "#92400e",
    hp: 20, move: 4, atk: 7, def: 2, range: [1, 1], speed: 5,
    ability: "Sap Burst", abilityCd: 0, abilityRange: [1, 1],
    abilityText: "Hits shove you 1 tile — toward the mycelium, if he can.",
    blurb: "Carries a belly of volatile sap and bad intentions.",
  },
  diver: {
    name: "Spore Skitter", icon: "m", color: "#38bdf8", dark: "#075985",
    hp: 19, move: 6, atk: 9, def: 2, range: [1, 1], speed: 11,
    ability: "Spore Runner", abilityCd: 0, abilityRange: [1, 1],
    abilityText: "Immune to SPORED; +3 atk standing in mycelium; skitters cheaply.",
    blurb: "The spore bed is his road. Bare moss slows him down.",
  },
  boss: {
    name: "Rotmaw Queen", icon: "Q", color: "#dc2626", dark: "#450a0a",
    hp: 46, move: 4, atk: 12, def: 4, range: [1, 2], speed: 7,
    ability: "Rot Call", abilityCd: 0, abilityRange: [1, 2],
    abilityText: "Every 3rd round she calls the rot in early.",
    blurb: "She does not fear the spores. She schedules the rot.",
  },
  citizen: {
    name: "Sproutling", icon: "c", color: "#f8fafc", dark: "#64748b",
    hp: 12, move: 0, atk: 0, def: 0, range: [0, 0], speed: 1,
    ability: "Wait for rescue", abilityCd: 0, abilityRange: [0, 0],
    abilityText: "End a glowcap's move beside a sproutling to rescue them.",
    blurb: "A baby mushroom, stranded in beetle country.",
  },
};

TB.HERO_ROSTER = [
  { cls: "warden", name: "BRYN" },
  { cls: "storm", name: "LUX" },
  { cls: "medic", name: "PIA" },
  { cls: "harpoon", name: "THORN" },
  { cls: "keeper", name: "UMA" },
];

TB.classOf = function classOf(unit) { return TB.CLASSES[unit.cls]; };
TB.isHeroClass = function isHeroClass(cls) {
  return ["warden", "storm", "medic", "harpoon", "keeper"].indexOf(cls) >= 0;
};
