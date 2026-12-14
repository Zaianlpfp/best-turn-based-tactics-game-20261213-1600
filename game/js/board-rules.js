/* board-rules.js — the rules of the glowing grove.
   Movement (Dijkstra over terrain costs, zone of control), the spore
   creep that rewrites the map, SPORED status, push/pull physics, rescue
   and objective checks. (Internal names keep the old tide/wet spelling:
   tide = spore creep, wet = SPORED, water tile = mycelium.)
   No drawing, no input: pure state in, state out, so the dossier
   simulation in main.ts can mirror the same rules. */
window.TB = window.TB || {};

TB.key = function key(x, y) { return x + "," + y; };
TB.inBoard = function inBoard(x, y) { return x >= 0 && y >= 0 && x < TB.COLS && y < TB.ROWS; };
TB.distance = function distance(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); };

TB.createUnit = function createUnit(id, cls, name, side, x, y) {
  var c = TB.CLASSES[cls];
  return {
    id: id, cls: cls, name: name, side: side, x: x, y: y,
    hp: c.hp, maxHp: c.hp, acted: false, moved: false, cd: 0,
    wet: false, growth: 0, px: x, py: y, flash: 0, rescued: false,
  };
};

TB.createBattle = function createBattle(mapIdx, difficulty) {
  var map = TB.MAPS[mapIdx];
  var units = [], id = 1;
  map.heroes.forEach(function (h, i) {
    units.push(TB.createUnit(id++, h[0], TB.HERO_ROSTER[i].name, "hero", h[1], h[2]));
  });
  map.enemies.forEach(function (e) { units.push(TB.createUnit(id++, e[0], e[3], "enemy", e[1], e[2])); });
  map.citizens.forEach(function (c) { units.push(TB.createUnit(id++, "citizen", c[2], "citizen", c[0], c[1])); });
  var state = {
    mapIdx: mapIdx, map: map, difficulty: difficulty || "Captain",
    grid: map.grid.map(function (r) { return r.split(""); }),
    units: units, nextId: id,
    round: 1, phase: "player", selectedId: null, hoverTile: null,
    mode: "move", abilityArmed: false,
    tideLevel: 0, tideTimer: map.tideEvery, gateDelay: 0,
    morale: 50, rescued: 0, kills: 0, damageDealt: 0, blooms: 0,
    log: [map.intro], floaters: [], effects: [], actingId: null,
    result: null, undo: null, shake: 0, time: 0, muted: false,
    forecastTargetId: null, hoverPath: null,
  };
  units.forEach(function (u) { TB.markWetIfInWater(state, u); });
  return state;
};

TB.unitById = function unitById(state, id) {
  return state.units.find(function (u) { return u.id === id && u.hp > 0 && !u.rescued; }) || null;
};
TB.unitAt = function unitAt(state, x, y) {
  return state.units.find(function (u) { return u.hp > 0 && !u.rescued && u.x === x && u.y === y; }) || null;
};
TB.terrainAt = function terrainAt(state, x, y) { return TB.TERRAIN[state.grid[y][x]]; };
TB.tileChar = function tileChar(state, x, y) { return state.grid[y][x]; };
TB.isWater = function isWater(state, x, y) { return state.grid[y][x] === "~"; };
TB.aliveHeroes = function aliveHeroes(state) { return state.units.filter(function (u) { return u.side === "hero" && u.hp > 0; }); };
TB.aliveEnemies = function aliveEnemies(state) { return state.units.filter(function (u) { return u.side === "enemy" && u.hp > 0; }); };

TB.addLog = function addLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 6) state.log.pop();
};
TB.addFloater = function addFloater(state, x, y, text, color, big) {
  state.floaters.push({ x: x, y: y, text: text, color: color || "#fff", big: !!big, born: state.time, life: 1.6 });
};

/* Initiative: fastest first. The turn-order strip renders exactly this. */
TB.turnOrder = function turnOrder(state) {
  return state.units
    .filter(function (u) { return u.hp > 0 && !u.rescued && u.side !== "citizen"; })
    .slice()
    .sort(function (a, b) {
      var d = TB.CLASSES[b.cls].speed - TB.CLASSES[a.cls].speed;
      return d !== 0 ? d : a.id - b.id;
    });
};

/* Dijkstra move range with terrain costs and zone of control: stepping
   beside a foe ends your move, so screens and chokepoints hold.
   Mycelium costs 3 for beetles, 1 for glowcaps rootstepping through
   their own network (and for Spore Skitters). Returns Map key ->
   {x, y, cost, path:[[x,y],...]} including the start tile. */
TB.computeMoveRange = function computeMoveRange(state, unit) {
  var cls = TB.CLASSES[unit.cls];
  var best = new Map(), out = new Map();
  var startKey = TB.key(unit.x, unit.y);
  best.set(startKey, 0);
  out.set(startKey, { x: unit.x, y: unit.y, cost: 0, path: [[unit.x, unit.y]] });
  var frontier = [{ x: unit.x, y: unit.y, cost: 0, path: [[unit.x, unit.y]] }];
  while (frontier.length) {
    frontier.sort(function (a, b) { return a.cost - b.cost; });
    var cur = frontier.shift();
    if (cur.cost > (best.get(TB.key(cur.x, cur.y)) || 0)) continue;
    var besideFoe = state.units.some(function (e) {
      return e.hp > 0 && !e.rescued && e.side !== unit.side && e.side !== "citizen" &&
        Math.abs(e.x - cur.x) + Math.abs(e.y - cur.y) === 1;
    });
    if (besideFoe && !(cur.x === unit.x && cur.y === unit.y)) continue;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var i = 0; i < dirs.length; i++) {
      var nx = cur.x + dirs[i][0], ny = cur.y + dirs[i][1];
      if (!TB.inBoard(nx, ny)) continue;
      var terr = TB.terrainAt(state, nx, ny);
      if (terr.cost >= 99) continue;
      var occ = TB.unitAt(state, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      var step = terr.cost;
      if (TB.isWater(state, nx, ny) && (unit.cls === "diver" || unit.side === "hero")) step = 1;
      var nc = cur.cost + step;
      if (nc > cls.move) continue;
      var k = TB.key(nx, ny);
      if (nc < (best.get(k) === undefined ? 1e9 : best.get(k))) {
        best.set(k, nc);
        var path = cur.path.concat([[nx, ny]]);
        frontier.push({ x: nx, y: ny, cost: nc, path: path });
        if (!occ) out.set(k, { x: nx, y: ny, cost: nc, path: path });
      }
    }
  }
  return out;
};

/* Attack reach from a tile: class range, +1 from a high platform. */
TB.attackRangeFrom = function attackRangeFrom(state, unit, x, y) {
  var r = TB.CLASSES[unit.cls].range.slice();
  r[1] += TB.terrainAt(state, x, y).rangeBonus;
  return r;
};
TB.canAttackFrom = function canAttackFrom(state, unit, x, y, target) {
  var r = TB.attackRangeFrom(state, unit, x, y);
  var d = Math.abs(x - target.x) + Math.abs(y - target.y);
  return d >= r[0] && d <= r[1];
};
TB.attackableTargets = function attackableTargets(state, unit) {
  return state.units.filter(function (e) {
    return e.hp > 0 && !e.rescued && e.side !== unit.side && e.side !== "citizen" &&
      TB.canAttackFrom(state, unit, unit.x, unit.y, e);
  });
};

/* Standing in mycelium dusts a beetle with spores (Skitters excepted;
   glowcaps are immune — it is their network, and it makes them GROW).
   SPORED is the combo resource: bloomshock hits SPORED targets for +6
   and arcs between them. */
TB.markWetIfInWater = function markWetIfInWater(state, unit) {
  if (unit.side !== "hero" && unit.cls !== "diver" && TB.isWater(state, unit.x, unit.y) && !unit.wet) {
    unit.wet = true;
    return true;
  }
  return false;
};

/* The spore creep spreads: the next batch of tiles becomes glowing
   mycelium. Beetles caught on them are SPORED; glowcaps standing there
   GROW. The board itself changes shape every two rounds. */
TB.applyTideRise = function applyTideRise(state) {
  var batch = state.map.flood[state.tideLevel];
  state.tideLevel++;
  state.tideTimer = state.map.tideEvery;
  if (!batch) { TB.addLog(state, "The mycelium covers the grove — nowhere left to hide."); return []; }
  var flooded = [];
  batch.forEach(function (t) {
    if (state.grid[t[1]][t[0]] !== "~" && state.grid[t[1]][t[0]] !== "G" && state.grid[t[1]][t[0]] !== "#") {
      state.grid[t[1]][t[0]] = "~";
      flooded.push(t);
      var u = TB.unitAt(state, t[0], t[1]);
      if (u && TB.markWetIfInWater(state, u)) TB.addFloater(state, u.x, u.y, "SPORED!", "#e879f9", true);
      if (u && u.side === "hero" && u.growth < 2) { u.growth++; TB.addFloater(state, u.x, u.y, "GREW! \u{1F331}\u00d7" + u.growth, "#a3e635", true); }
    }
  });
  TB.addLog(state, "\u{1F344} SPORE CREEP — mycelium spreads to " + flooded.length + " tiles. SPORED beetles take +6 from bloomshock!");
  return flooded;
};

/* Shove a unit in a straight line. Trunks and bodies stop it early (and
   hurt). Landing in mycelium spores a beetle and adds splash damage. */
TB.pushUnit = function pushUnit(state, unit, dx, dy, tiles) {
  var moved = 0, slammed = false, passedWater = false;
  for (var i = 0; i < tiles; i++) {
    var nx = unit.x + dx, ny = unit.y + dy;
    if (!TB.inBoard(nx, ny) || TB.terrainAt(state, nx, ny).cost >= 99 || TB.unitAt(state, nx, ny)) {
      slammed = moved < tiles;
      break;
    }
    unit.x = nx; unit.y = ny; moved++;
    if (TB.isWater(state, nx, ny)) passedWater = true;
  }
  /* Shoved through the spore bed counts as SPORED, even if the push
     overshoots a one-tile bed and lands on bare moss. */
  var soaked = TB.markWetIfInWater(state, unit);
  if (passedWater && unit.side !== "hero" && unit.cls !== "diver" && !unit.wet) { unit.wet = true; soaked = true; }
  return { moved: moved, slammed: slammed, soaked: soaked, inWater: TB.isWater(state, unit.x, unit.y) || passedWater };
};

/* Drag a unit toward the tendril lancer along the dominant axis. */
TB.pullUnit = function pullUnit(state, unit, toward, tiles) {
  var dx = Math.sign(toward.x - unit.x), dy = Math.sign(toward.y - unit.y);
  if (Math.abs(toward.x - unit.x) >= Math.abs(toward.y - unit.y)) dy = 0; else dx = 0;
  return TB.pushUnit(state, unit, dx, dy, tiles);
};

/* Ending a move beside a sproutling rescues them. */
TB.checkRescues = function checkRescues(state, hero) {
  var rescuedNow = [];
  state.units.forEach(function (u) {
    if (u.side === "citizen" && u.hp > 0 && !u.rescued && TB.distance(hero, u) === 1) {
      u.rescued = true;
      state.rescued++;
      state.morale = Math.min(100, state.morale + 12);
      rescuedNow.push(u);
      TB.addFloater(state, u.x, u.y, "RESCUED! ✓", "#4ade80", true);
      TB.addLog(state, hero.name + " rescues " + u.name + " (" + state.rescued + "/" + (state.map.rescueGoal || 3) + ").");
    }
  });
  return rescuedNow;
};

TB.spawnReinforcements = function spawnReinforcements(state) {
  var spawned = [];
  (state.map.reinforcements || []).forEach(function (wave) {
    if (wave.round !== state.round) return;
    wave.units.forEach(function (e) {
      if (TB.unitAt(state, e[1], e[2])) return;
      var u = TB.createUnit(state.nextId++, e[0], e[3], "enemy", e[1], e[2]);
      state.units.push(u);
      spawned.push(u);
      TB.markWetIfInWater(state, u);
      TB.addFloater(state, u.x, u.y, "REINFORCEMENTS!", "#f87171", true);
    });
  });
  if (spawned.length) TB.addLog(state, "More beetles gnaw in from the dark!");
  return spawned;
};

/* Win/lose by map objective. Returns "victory" | "defeat" | null. */
TB.checkObjective = function checkObjective(state) {
  if (TB.aliveHeroes(state).length === 0) return "defeat";
  var kind = state.map.objectiveKind;
  if (kind === "rout" && TB.aliveEnemies(state).length === 0) return "victory";
  if (kind === "hold" && (state.round > state.map.holdRounds || TB.aliveEnemies(state).length === 0)) return "victory";
  if (kind === "rescue") {
    if (state.rescued >= state.map.rescueGoal) return "victory";
    var citizensLeft = state.units.some(function (u) { return u.side === "citizen" && u.hp > 0 && !u.rescued; });
    if (!citizensLeft && state.rescued < state.map.rescueGoal) return "defeat";
  }
  return null;
};

/* Undo snapshot: taken when a hero is selected, before they move. */
TB.snapshotForUndo = function snapshotForUndo(state, unit) {
  state.undo = {
    unitId: unit.id, x: unit.x, y: unit.y, moved: unit.moved,
    wet: unit.wet, rescued: state.rescued, morale: state.morale,
    citizens: state.units.filter(function (u) { return u.side === "citizen"; })
      .map(function (u) { return { id: u.id, rescued: u.rescued }; }),
  };
};
TB.restoreUndo = function restoreUndo(state) {
  if (!state.undo) return false;
  var u = TB.unitById(state, state.undo.unitId);
  if (!u || u.acted) return false;
  u.x = state.undo.x; u.y = state.undo.y; u.px = u.x; u.py = u.y;
  u.moved = state.undo.moved; u.wet = state.undo.wet;
  state.rescued = state.undo.rescued; state.morale = state.undo.morale;
  state.undo.citizens.forEach(function (c) {
    var cit = state.units.find(function (x) { return x.id === c.id; });
    if (cit) cit.rescued = c.rescued;
  });
  state.undo = null;
  return true;
};
