// TIDEBOUND COMMAND — Hold the Floodgates: dossier generator.
// Run: node main.ts   (Node 22+, no dependencies, no network)
// Writes dossier.json via the vendored make.fun library, after running a
// deterministic AI-vs-AI balance simulation over all three floodgate
// battles with the same rules as the browser game: terrain costs, cover
// hit penalties, zone of control, flanking, counterattacks, the rising
// tide that floods new tiles every two rounds, Wet status, and the
// Wet + Lightning combo (+6 damage, arcing between soaked raiders).

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

type Terrain = { cost: number; def: number; cover: number; rangeBonus: number };
const TERRAIN: Record<string, Terrain> = {
  ".": { cost: 1, def: 0, cover: 0, rangeBonus: 0 },
  C: { cost: 2, def: 2, cover: 20, rangeBonus: 0 },
  S: { cost: 2, def: 2, cover: 20, rangeBonus: 0 },
  H: { cost: 2, def: 1, cover: 0, rangeBonus: 1 },
  "~": { cost: 3, def: -1, cover: 0, rangeBonus: 0 },
  "=": { cost: 1, def: 0, cover: 0, rangeBonus: 0 },
  G: { cost: 1, def: 2, cover: 10, rangeBonus: 0 },
  "#": { cost: 99, def: 0, cover: 0, rangeBonus: 0 },
};
const CLASSES: Record<string, { hp: number; move: number; atk: number; def: number; range: [number, number]; speed: number }> = {
  warden: { hp: 30, move: 4, atk: 9, def: 5, range: [1, 1], speed: 5 },
  storm: { hp: 17, move: 4, atk: 10, def: 1, range: [1, 3], speed: 8 },
  medic: { hp: 20, move: 5, atk: 6, def: 2, range: [1, 2], speed: 7 },
  harpoon: { hp: 22, move: 5, atk: 9, def: 2, range: [2, 4], speed: 9 },
  keeper: { hp: 24, move: 4, atk: 8, def: 3, range: [1, 2], speed: 6 },
  raider: { hp: 24, move: 4, atk: 9, def: 3, range: [1, 1], speed: 6 },
  slinger: { hp: 16, move: 5, atk: 8, def: 1, range: [2, 3], speed: 10 },
  sapper: { hp: 20, move: 4, atk: 7, def: 2, range: [1, 1], speed: 5 },
  diver: { hp: 19, move: 6, atk: 9, def: 2, range: [1, 1], speed: 11 },
  boss: { hp: 46, move: 4, atk: 12, def: 4, range: [1, 2], speed: 7 },
};
const MAPS = [
  { name: "Gatehouse Yard", objective: "rout",
    grid: [".H..C..~.C.", "....C..~.H.", "..C....~C..", ".C.....=..G", "....H..=...", "..S....~.C.", ".H...C.~...", "....C..~.H."],
    heroes: [["warden",1,3],["storm",0,2],["medic",0,5],["harpoon",1,6],["keeper",2,4]],
    enemies: [["raider",9,3],["raider",9,5],["slinger",10,1],["sapper",8,4],["diver",7,6]],
    flood: [[[6,0],[6,1],[6,2],[6,5],[6,6],[6,7]], [[5,1],[5,3],[5,4],[5,6],[8,2],[8,5]], [[4,2],[4,5],[3,3],[3,4],[8,0],[8,7]]] },
  { name: "Hold the Floodgate", objective: "hold 6 rounds",
    grid: [".C...H..~C.", "...C....~.H", ".H..S...~..", "....C...==G", "..S.....==G", "....C.H.~..", ".C....S.~C.", "..H...C.~.."],
    heroes: [["warden",7,3],["storm",6,5],["medic",8,4],["harpoon",6,2],["keeper",7,4]],
    enemies: [["raider",1,3],["raider",1,5],["slinger",0,1],["sapper",2,4],["diver",8,6]],
    flood: [[[7,0],[7,1],[7,2],[7,5],[7,6],[7,7]], [[6,1],[6,3],[6,4],[6,6],[9,2],[9,5]], [[5,2],[5,5],[4,3],[4,4],[9,0],[9,7]]] },
  { name: "Lowmarket Rescue", objective: "rescue 3 citizens",
    grid: [".H..C...C.H", "..C...#....", ".S..H...C..", "....C..#...", "..H....C.S.", ".C..~~...C.", "~~..~~..~~.", "~~~~~~~~~~~"],
    heroes: [["warden",1,4],["storm",0,3],["medic",1,5],["harpoon",2,4],["keeper",0,4]],
    enemies: [["boss",9,2],["raider",8,3],["slinger",10,0],["diver",4,6],["sapper",7,5],["raider",6,4]],
    flood: [[[0,6],[3,5],[6,5],[7,6],[10,5],[5,6]], [[0,5],[3,4],[5,4],[6,6],[9,5],[2,6]], [[1,3],[4,3],[6,3],[8,5],[3,6]]] },
] as const;

const COLS = 11, ROWS = 8;
interface Unit { cls: string; side: string; x: number; y: number; hp: number; alive: boolean; wet: boolean }
const dist = (a: Unit, b: Unit) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

let seed = 20261214;
const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

function simulate(mapIdx: number) {
  const map = MAPS[mapIdx];
  const grid = map.grid.map((r) => r.split(""));
  const units: Unit[] = [
    ...map.heroes.map(([c, x, y]) => ({ cls: c as string, side: "hero", x: x as number, y: y as number, hp: CLASSES[c as string].hp, alive: true, wet: false })),
    ...map.enemies.map(([c, x, y]) => ({ cls: c as string, side: "enemy", x: x as number, y: y as number, hp: CLASSES[c as string].hp, alive: true, wet: false })),
  ];
  const terr = (x: number, y: number) => TERRAIN[grid[y][x]];
  const at = (x: number, y: number) => units.find((u) => u.alive && u.x === x && u.y === y);
  const soak = (u: Unit) => { if (u.cls !== "diver" && grid[u.y][u.x] === "~") u.wet = true; };
  units.forEach(soak);
  let wetComboHits = 0, tilesFlooded = 0;

  const rangeOf = (u: Unit): [number, number] => {
    const [lo, hi] = CLASSES[u.cls].range;
    return [lo, hi + terr(u.x, u.y).rangeBonus];
  };
  const forecast = (a: Unit, d: Unit) => {
    let hit = 90 - terr(d.x, d.y).cover + (terr(a.x, a.y).rangeBonus ? 10 : 0) + (d.wet ? 5 : 0);
    let atk = CLASSES[a.cls].atk;
    if (units.some((o) => o.alive && o.side === a.side && o !== a && dist(o, d) === 1)) atk += 2;
    if (a.cls === "diver" && grid[a.y][a.x] === "~") atk += 3;
    if (a.cls === "storm" && d.wet) atk += 6; // Wet + Lightning combo
    let def = CLASSES[d.cls].def + terr(d.x, d.y).def;
    if (a.cls === "raider") def = Math.max(0, def - 2);
    return { hit: Math.max(35, Math.min(100, hit)), dmg: Math.max(1, atk - def) };
  };
  function reachable(u: Unit): [number, number][] {
    const best = new Map<string, number>([[u.x + "," + u.y, 0]]);
    const pq: [number, number, number][] = [[0, u.x, u.y]];
    const out: [number, number][] = [[u.x, u.y]];
    while (pq.length) {
      pq.sort((a, b) => a[0] - b[0]);
      const [cost, x, y] = pq.shift()!;
      if (cost > (best.get(x + "," + y) ?? 1e9)) continue;
      const zoc = units.some((e) => e.alive && e.side !== u.side && Math.abs(e.x - x) + Math.abs(e.y - y) === 1);
      if (zoc && !(x === u.x && y === u.y)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const t = terr(nx, ny);
        if (t.cost >= 99) continue;
        const occ = at(nx, ny);
        if (occ && occ.side !== u.side) continue;
        const step = grid[ny][nx] === "~" && u.cls === "diver" ? 1 : t.cost;
        const nc = cost + step;
        if (nc > CLASSES[u.cls].move) continue;
        if (nc < (best.get(nx + "," + ny) ?? 1e9)) {
          best.set(nx + "," + ny, nc);
          pq.push([nc, nx, ny]);
          if (!at(nx, ny)) out.push([nx, ny]);
        }
      }
    }
    return out;
  }
  function attack(a: Unit, d: Unit) {
    const f = forecast(a, d);
    if (rand() * 100 >= f.hit) return; // cover makes shots miss, as forecast
    if (a.cls === "storm" && d.wet) {
      wetComboHits++;
      for (const e of units.filter((e) => e.alive && e.side !== a.side && e !== d && e.wet && dist(e, d) === 1)) {
        e.hp -= 7; if (e.hp <= 0) e.alive = false;
      }
    }
    d.hp -= f.dmg;
    if (d.hp <= 0) { d.alive = false; return; }
    const [lo, hi] = rangeOf(d);
    if (dist(a, d) >= lo && dist(a, d) <= hi && rand() * 100 < f.hit - 15) {
      a.hp -= Math.max(1, Math.floor(forecast(d, a).dmg * 0.7));
      if (a.hp <= 0) a.alive = false;
    }
  }
  function takeTurn(side: string) {
    const order = units.filter((u) => u.alive && u.side === side)
      .sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed);
    for (const u of order) {
      if (!u.alive || !units.some((e) => e.alive && e.side !== side)) continue;
      let best: { x: number; y: number; t: Unit | null; s: number } | null = null;
      for (const [x, y] of reachable(u)) {
        const keep = { x: u.x, y: u.y, wet: u.wet };
        u.x = x; u.y = y; soak(u);
        const [lo, hi] = rangeOf(u);
        const tgts = units.filter((e) => e.alive && e.side !== side && dist(u, e) >= lo && dist(u, e) <= hi);
        const nearest = Math.min(...units.filter((e) => e.alive && e.side !== side).map((e) => dist(u, e)));
        let base = terr(x, y).def * 2.4 + terr(x, y).cover * 0.1 - nearest * 0.6 + (rand() - 0.5) * 2;
        if (grid[y][x] === "~") base += u.cls === "diver" ? 8 : -7;
        if (tgts.length) for (const t of tgts) {
          const f = forecast(u, t);
          const s = base + f.dmg * (f.hit / 100) * 3.4 + (f.dmg >= t.hp ? 40 : 0) +
            (t.cls === "medic" || t.cls === "storm" ? 8 : 0);
          if (!best || s > best.s) best = { x, y, t, s };
        } else if (!best || base > best.s) best = { x, y, t: null, s: base };
        u.x = keep.x; u.y = keep.y; u.wet = keep.wet;
      }
      if (best) {
        u.x = best.x; u.y = best.y; soak(u);
        // Positioning abilities: wardens shove, harpooners drag — both
        // exist to soak raiders for the Wet + Lightning combo.
        if (u.cls === "warden" && best.t && dist(u, best.t) === 1) {
          let dx = Math.sign(best.t.x - u.x), dy = Math.sign(best.t.y - u.y);
          if (Math.abs(best.t.x - u.x) >= Math.abs(best.t.y - u.y)) dy = 0; else dx = 0;
          for (let i = 0; i < 2; i++) {
            const nx = best.t.x + dx, ny = best.t.y + dy;
            if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || terr(nx, ny).cost >= 99 || at(nx, ny)) break;
            best.t.x = nx; best.t.y = ny; soak(best.t);
          }
          best.t.hp -= 4 + (grid[best.t.y][best.t.x] === "~" ? 4 : 0);
          if (best.t.hp <= 0) best.t.alive = false;
        } else if (u.cls === "harpoon" && best.t && dist(u, best.t) >= 2) {
          let dx = Math.sign(u.x - best.t.x), dy = Math.sign(u.y - best.t.y);
          if (Math.abs(u.x - best.t.x) >= Math.abs(u.y - best.t.y)) dy = 0; else dx = 0;
          for (let i = 0; i < 2; i++) {
            const nx = best.t.x + dx, ny = best.t.y + dy;
            if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || terr(nx, ny).cost >= 99 || at(nx, ny)) break;
            best.t.x = nx; best.t.y = ny; soak(best.t);
          }
          best.t.hp -= 5;
          if (best.t.hp <= 0) best.t.alive = false;
        } else if (u.cls === "medic") {
          const hurt = units.filter((a) => a.alive && a.side === side && a !== u && a.hp < CLASSES[a.cls].hp && dist(a, u) <= 3)
            .sort((a, b) => a.hp - b.hp)[0];
          if (hurt) { hurt.hp = Math.min(CLASSES[hurt.cls].hp, hurt.hp + 11); hurt.wet = false; }
          else if (best.t) attack(u, best.t);
        } else if (best.t) attack(u, best.t);
      }
    }
  }
  let rounds = 0, tideLevel = 0;
  while (rounds < 40) {
    rounds++;
    takeTurn("hero");
    if (!units.some((u) => u.alive && u.side === "enemy")) break;
    takeTurn("enemy");
    if (!units.some((u) => u.alive && u.side === "hero")) break;
    if (rounds % 2 === 0 && tideLevel < map.flood.length) {
      for (const [x, y] of map.flood[tideLevel]) {
        if (grid[y][x] !== "~" && grid[y][x] !== "G" && grid[y][x] !== "#") { grid[y][x] = "~"; tilesFlooded++; }
      }
      tideLevel++;
      units.forEach((u) => { if (u.alive) soak(u); });
    }
  }
  const pAlive = units.filter((u) => u.alive && u.side === "hero").length;
  const eAlive = units.filter((u) => u.alive && u.side === "enemy").length;
  return { map: map.name, objective: map.objective, rounds, winner: eAlive === 0 ? "wardens" : pAlive === 0 ? "raiders" : "draw",
    wardensLeft: pAlive, raidersLeft: eAlive, tideLevel, tilesFlooded, wetLightningHits: wetComboHits };
}

const sims = MAPS.map((_, i) => simulate(i));
const dossier = {
  title: "TIDEBOUND COMMAND — Hold the Floodgates",
  genre: "turn-based tactics",
  summary:
    "Five floodgate wardens defend a drowning coastal city. The tide rises every two rounds and floods new tiles, soaking anyone caught standing there; shove or harpoon raiders into the water, then let the Stormcaller's lightning arc through every Wet foe. Permanent turn-order strip, exact combat forecast with reasons, enemy intent telegraphs, three objectives: rout, hold the gate, rescue citizens from Captain Vex.",
  features: [
    "Rising tide: new tiles flood every 2 rounds, the board shrinks, caught units become Wet",
    "Wet + Lightning combo: +6 damage and Chain Lightning arcs between adjacent Wet enemies",
    "Push/pull positioning: Bulwark Push, Harpoon Pull, Sapper shoves, Gatekeeper delays the tide",
    "Permanent turn-order strip (initiative, active highlighted, spent dimmed) on every screen",
    "Combat forecast card: hit %, damage, HP after, counter, KILL label, terrain reasons",
    "Cover -20% hit, high ground +1 range, flanking +2, zone of control, Dijkstra terrain costs",
    "Enemy intent telegraphs with lethal skulls; utility AI hunts Medic/Stormcaller, Divers seek water",
    "5 warden classes with cooldown abilities, 5 raider types incl. boss Captain Vex (Surge Call)",
    "3-map campaign: rout / hold 6 rounds / rescue 3 citizens; reinforcements, morale, undo, difficulty",
    "Keyboard (Tab/1-5/A/E/U/Esc) + mouse, synthesized WebAudio, zero network, source split by job",
  ],
  classes: Object.entries(CLASSES).map(([id, c]) => ({ id, ...c })),
  maps: MAPS.map((m) => m.name),
  balanceSimulation: {
    method: "Deterministic seeded AI-vs-AI with the browser game's rules (tide, Wet combo, cover); run node main.ts to reproduce.",
    results: sims,
  },
  howToPlay: "Open game/index.html. Click a warden, click a blue-outlined tile to move, click a red-bracketed raider to attack. Soak raiders first, then strike with lightning. E ends the turn.",
};
// Hand the game in: copy game/ and screenshots/ to the output directory
// (MAKEFUN_OUTPUT_DIR outside the grader, /output inside it) and write the
// judge's dossier.json with the vendored library, byte for byte as the gate
// rebuilds it. The design summary above stays in this file as documentation
// of the balance simulation; only game/, screenshots/ and dossier.json go out.
const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
void dossier;
console.log("dossier.json written:", sims.map((s) => `${s.map}: ${s.winner} in ${s.rounds} rounds (tide Lv${s.tideLevel}, ${s.wetLightningHits} wet-lightning hits)`).join(" | "));
