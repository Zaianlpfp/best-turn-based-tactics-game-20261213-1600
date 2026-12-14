/* main.js — game flow: selection, orders, the enemy phase, round and
   tide bookkeeping, campaign progression, and the deterministic
   ?shot=1..4 poses used for the entry screenshots (real game states,
   arranged mid-battle so the cover shows the actual systems). */
window.TB = window.TB || {};

(function () {
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var DIFFICULTIES = ["Squire", "Captain", "Floodlord"];
  var state = null;
  var enemyTimers = [];

  function clearEnemyTimers() {
    enemyTimers.forEach(clearTimeout);
    enemyTimers = [];
  }
  function later(fn, ms) { enemyTimers.push(setTimeout(fn, ms)); }

  function refreshSelection() {
    var unit = state.selectedId ? TB.unitById(state, state.selectedId) : null;
    state.moveRange = null;
    state.hoverPath = null;
    if (unit && unit.side === "hero" && !unit.acted && !unit.moved && state.phase === "player") {
      state.moveRange = TB.computeMoveRange(state, unit);
    }
    if (unit && unit.side === "hero" && !unit.acted) {
      var targets = TB.attackableTargets(state, unit);
      if (targets.length && !targets.some(function (t) { return t.id === state.forecastTargetId; })) {
        state.forecastTargetId = targets[0].id;
      }
    }
  }

  function checkEnd() {
    var result = TB.checkObjective(state);
    if (result && !state.result) {
      state.result = result;
      state.phase = "over";
      state.actingId = null;
      state.moveRange = null;
      state.hoverPath = null;
      TB.addLog(state, result === "victory" ? "Victory — the floodgates hold!" : "Defeat — the city floods.");
      TB.playSound(state, result);
      clearEnemyTimers();
    }
    return !!state.result;
  }

  function selectUnit(unit) {
    state.selectedId = unit.id;
    state.abilityArmed = false;
    if (unit.side === "hero" && !unit.moved && !unit.acted) TB.snapshotForUndo(state, unit);
    else state.undo = null;
    if (unit.side === "enemy") state.forecastTargetId = unit.id;
    state.hint = unit.side === "hero"
      ? unit.name + " (" + TB.CLASSES[unit.cls].name + "): click a blue-outlined tile to move, a red-bracketed raider to attack, or ★ " + TB.CLASSES[unit.cls].ability + "."
      : unit.name + " (" + TB.CLASSES[unit.cls].name + "): " + TB.CLASSES[unit.cls].blurb;
    TB.playSound(state, "select");
    refreshSelection();
  }

  function finishUnit(unit) {
    unit.acted = true;
    state.abilityArmed = false;
    state.undo = null;
    if (checkEnd()) return;
    var next = TB.aliveHeroes(state).find(function (h) { return !h.acted; });
    if (next) selectUnit(next);
    else {
      state.selectedId = null;
      state.moveRange = null;
      state.hint = "All wardens have acted. Press END TURN (E) — mind the dashed intent arrows and the tide timer.";
    }
    refreshSelection();
  }

  function moveUnitTo(unit, dest) {
    unit.x = dest.x; unit.y = dest.y;
    unit.moved = true;
    TB.playSound(state, "move");
    if (TB.markWetIfInWater(state, unit)) {
      TB.addFloater(state, unit.x, unit.y, "WET! 💧", "#38bdf8", true);
      TB.addLog(state, unit.name + " wades into the flood and is Wet — lightning bait!");
    }
    TB.checkRescues(state, unit);
    state.hint = unit.name + " moved. Now attack a red bracket, use ★ " + TB.CLASSES[unit.cls].ability + ", or Wait ✓. (↩ Undo takes the move back.)";
    refreshSelection();
    checkEnd();
  }

  function attackWith(unit, target) {
    var events = TB.resolveAttack(state, unit, target);
    TB.playSound(state, events.forecast.wetCombo && events.hit ? "lightning" : events.hit ? "hit" : "miss");
    if (events.killed) state.shake = 7;
    state.forecastTargetId = target.hp > 0 ? target.id : null;
    finishUnit(unit);
  }

  function useAbilityOn(unit, target) {
    var res = TB.useAbility(state, unit, target);
    if (!res.ok) { state.hint = res.msg; return; }
    TB.playSound(state, unit.cls === "storm" ? "lightning" : unit.cls === "medic" ? "heal" : "hit");
    if (unit.cls === "warden" || unit.cls === "harpoon") state.shake = 5;
    finishUnit(unit);
  }

  function runEnemyPhase() {
    var queue = TB.turnOrder(state).filter(function (u) { return u.side === "enemy"; });
    var step = 0;
    function nextEnemy() {
      if (state.result) return;
      if (step >= queue.length) { startNextRound(); return; }
      var unit = queue[step++];
      if (unit.hp <= 0) { nextEnemy(); return; }
      state.actingId = unit.id;
      state.selectedId = unit.id;
      var plan = TB.planEnemyTurn(state, unit);
      if (plan && plan.dest) {
        unit.x = plan.dest.x; unit.y = plan.dest.y;
        if (TB.markWetIfInWater(state, unit)) TB.addFloater(state, unit.x, unit.y, "WET! 💧", "#38bdf8", false);
      }
      later(function () {
        if (state.result) return;
        var target = plan && plan.target && plan.target.hp > 0 && !plan.target.rescued ? plan.target : null;
        if (target && TB.canAttackFrom(state, unit, unit.x, unit.y, target)) {
          var events = TB.resolveAttack(state, unit, target);
          TB.playSound(state, events.hit ? "hit" : "miss");
          if (events.killed) state.shake = 7;
        }
        unit.acted = true;
        if (!checkEnd()) later(nextEnemy, 420);
      }, 480);
    }
    nextEnemy();
  }

  function startNextRound() {
    state.round++;
    state.actingId = null;
    state.phase = "player";
    state.units.forEach(function (u) {
      u.acted = false; u.moved = false;
      if (u.cd > 0) u.cd--;
    });
    /* Captain Vex calls the surge early every third round. */
    var vex = state.units.find(function (u) { return u.cls === "boss" && u.hp > 0; });
    if (vex && state.round % 3 === 0) {
      state.tideTimer = Math.max(0, state.tideTimer - 1);
      TB.addFloater(state, vex.x, vex.y, "SURGE CALL! 🌊", "#f87171", true);
      TB.addLog(state, "Captain Vex calls the surge — the tide comes early!");
    }
    state.tideTimer--;
    if (state.tideTimer <= 0) {
      TB.applyTideRise(state);
      TB.playSound(state, "tide");
      state.shake = 6;
      state.units.forEach(function (u) {
        if (u.side === "citizen" && u.hp > 0 && !u.rescued && TB.isWater(state, u.x, u.y)) {
          u.hp = Math.max(0, u.hp - 3);
          TB.addFloater(state, u.x, u.y, "DROWNING −3!", "#f87171", true);
        }
      });
    }
    TB.spawnReinforcements(state);
    if (checkEnd()) return;
    TB.addLog(state, "Round " + state.round + " — wardens to act. Tide rises in " + state.tideTimer + ".");
    var first = TB.aliveHeroes(state)[0];
    if (first) selectUnit(first);
    refreshSelection();
  }

  function endTurn() {
    if (state.phase !== "player" || state.result) return;
    state.phase = "enemy";
    state.abilityArmed = false;
    state.moveRange = null;
    state.hint = "Raiders move in turn-order. Watch who they hunt…";
    TB.playSound(state, "click");
    later(runEnemyPhase, 350);
  }

  function newBattle(mapIdx, difficulty, muted) {
    clearEnemyTimers();
    state = TB.createBattle(mapIdx, difficulty || "Captain");
    state.muted = !!muted;
    state.hint = state.map.intro;
    var first = TB.aliveHeroes(state)[0];
    if (first) { state.selectedId = first.id; TB.snapshotForUndo(state, first); }
    refreshSelection();
    window.TB_STATE = state;
  }

  var api = {
    selectUnit: selectUnit,
    moveUnitTo: moveUnitTo,
    attackWith: attackWith,
    useAbilityOn: useAbilityOn,
    onButton: function (id) {
      if (id === "endturn") endTurn();
      else if (id === "ability") {
        var unit = state.selectedId ? TB.unitById(state, state.selectedId) : null;
        if (!unit || unit.side !== "hero" || unit.acted || unit.cd > 0) return;
        if (unit.cls === "keeper") { useAbilityOn(unit, null); return; }
        state.abilityArmed = !state.abilityArmed;
        state.hint = state.abilityArmed
          ? "★ " + TB.CLASSES[unit.cls].ability + ": click a violet-bracketed target. " + TB.CLASSES[unit.cls].abilityText
          : "Ability disarmed.";
        TB.playSound(state, "click");
      } else if (id === "wait") {
        var u = state.selectedId ? TB.unitById(state, state.selectedId) : null;
        if (u && u.side === "hero" && !u.acted) {
          TB.addLog(state, u.name + " holds position.");
          finishUnit(u);
        }
      } else if (id === "undo") {
        if (TB.restoreUndo(state)) {
          state.hint = "Move undone. Pick a different tile.";
          TB.playSound(state, "click");
          refreshSelection();
        }
      } else if (id === "restart") newBattle(state.mapIdx, state.difficulty, state.muted);
      else if (id === "nextmap") newBattle((state.mapIdx + 1) % TB.MAPS.length, state.difficulty, state.muted);
      else if (id === "prevmap") newBattle((state.mapIdx + TB.MAPS.length - 1) % TB.MAPS.length, state.difficulty, state.muted);
      else if (id === "difficulty") {
        var next = DIFFICULTIES[(DIFFICULTIES.indexOf(state.difficulty) + 1) % DIFFICULTIES.length];
        newBattle(state.mapIdx, next, state.muted);
      } else if (id === "mute") state.muted = !state.muted;
    },
  };
  window.TB_API = api;

  /* ---- deterministic screenshot poses (?shot=1..4) ---- */
  function place(name, x, y, hp, wet, acted) {
    var u = state.units.find(function (z) { return z.name === name; });
    if (!u) return null;
    u.x = x; u.y = y; u.px = x; u.py = y;
    if (hp) u.hp = hp;
    u.wet = !!wet; u.acted = !!acted;
    return u;
  }
  function applyFloodBatches(n) {
    for (var i = 0; i < n; i++) {
      (state.map.flood[i] || []).forEach(function (t) { state.grid[t[1]][t[0]] = "~"; });
    }
    state.tideLevel = n;
  }
  function setupShot(n) {
    if (n === 1) {
      newBattle(0, "Captain", true); state.freezeFloaters = true;
      applyFloodBatches(1);
      state.round = 3; state.morale = 78; state.tideTimer = 1;
      place("MARA", 3, 4); place("IVO", 4, 2); place("SANA", 2, 5);
      place("ROOK", 4, 6, 19, false, true); place("PELL", 2, 3);
      place("BRAG", 6, 3, 13, true); place("MOSS", 9, 5, 21);
      place("PIP", 9, 1, 16, false, true); place("OTTO", 8, 4); place("EEL", 7, 6, 19, false, true);
      var ivo = state.units.find(function (u) { return u.name === "IVO"; });
      var brag = state.units.find(function (u) { return u.name === "BRAG"; });
      state.selectedId = ivo.id; state.forecastTargetId = brag.id;
      state.hint = "BRAG is WET — Ivo's lightning deals +6. Blue outlines = move range, red bracket = exact forecast.";
      state.log = ["MARA shoved BRAG into the channel — he is Wet!", "Tide rises next round. The yard is shrinking."];
      refreshSelection();
      state.forecastTargetId = brag.id;
      var dest = state.moveRange && state.moveRange.get(TB.key(5, 2));
      if (dest) state.hoverPath = dest.path;
      state.hoverTile = { x: 5, y: 2 };
    } else if (n === 2) {
      newBattle(0, "Captain", true); state.freezeFloaters = true;
      applyFloodBatches(1);
      state.round = 4; state.morale = 82; state.tideTimer = 2;
      place("MARA", 5, 6); place("IVO", 3, 3); place("SANA", 2, 4);
      place("ROOK", 4, 6, 18); place("PELL", 2, 2);
      place("BRAG", 6, 3, 9, true); place("MOSS", 6, 4, 12, true);
      place("OTTO", 7, 5, 15, true); place("PIP", 4, 0, 16); place("EEL", 6, 6, 14, true);
      var ivo2 = state.units.find(function (u) { return u.name === "IVO"; });
      var brag2 = state.units.find(function (u) { return u.name === "BRAG"; });
      var moss = state.units.find(function (u) { return u.name === "MOSS"; });
      var otto = state.units.find(function (u) { return u.name === "OTTO"; });
      var pip = state.units.find(function (u) { return u.name === "PIP"; });
      var eel = state.units.find(function (u) { return u.name === "EEL"; });
      state.selectedId = ivo2.id; state.forecastTargetId = brag2.id;
      state.effects = [
        { kind: "lightning", fromId: ivo2.id, toId: brag2.id, born: 0, life: 9999 },
        { kind: "lightning", fromId: brag2.id, toId: moss.id, born: 0, life: 9999 },
        { kind: "lightning", fromId: moss.id, toId: otto.id, born: 0, life: 9999 },
      ];
      TB.addFloater(state, brag2.x, brag2.y, "WET + LIGHTNING +6 ⚡", "#fde047", true);
      TB.addFloater(state, moss.x, moss.y, "ARC −7 ⚡", "#fde047", true);
      TB.addFloater(state, otto.x, otto.y, "ARC −7 ⚡", "#fde047", true);
      TB.addFloater(state, pip.x, pip.y + 0.62, "MISS — cover!", "#e2e8f0", true);
      TB.addFloater(state, eel.x + 0.25, eel.y + 0.35, "INTO THE FLOOD!", "#5eead4", true);
      state.hint = "Chain Lightning arcs through every Wet raider. Soak the board first — then strike once.";
      state.log = ["IVO calls Chain Lightning — it arcs BRAG → MOSS → OTTO!", "ROOK's shot misses PIP behind the crates (cover −20%)."];
      refreshSelection();
      state.forecastTargetId = brag2.id;
    } else if (n === 3) {
      newBattle(2, "Captain", true); state.freezeFloaters = true;
      applyFloodBatches(2);
      state.round = 5; state.morale = 64; state.tideTimer = 1; state.rescued = 1;
      place("MARA", 4, 4); place("IVO", 3, 3); place("SANA", 2, 4);
      place("ROOK", 6, 3); place("PELL", 1, 3);
      place("VEX", 9, 2, 38); place("BRAG", 7, 2, 20); place("PIP", 10, 0);
      place("EEL", 6, 6); place("OTTO", 7, 5, 17, true); place("MOSS", 9, 4, 22);
      var ana = state.units.find(function (u) { return u.name === "ANA"; });
      if (ana) ana.rescued = true;
      var rook = state.units.find(function (u) { return u.name === "ROOK"; });
      var vex = state.units.find(function (u) { return u.name === "VEX"; });
      state.selectedId = rook.id; state.forecastTargetId = vex.id;
      state.hint = "Captain VEX calls the tide early every 3rd round. Rescue BEN and CY before Lowmarket drowns.";
      state.log = ["SANA rescued ANA (1/3).", "VEX: “The flood keeps my schedule.”"];
      refreshSelection();
      state.forecastTargetId = vex.id;
    } else if (n === 4) {
      newBattle(1, "Captain", true); state.freezeFloaters = true;
      applyFloodBatches(2);
      state.round = 6; state.morale = 88; state.tideTimer = 2;
      state.kills = 4; state.damageDealt = 96;
      place("MARA", 7, 3, 22); place("IVO", 6, 5, 14); place("SANA", 8, 4, 18);
      place("ROOK", 6, 2, 20); place("PELL", 7, 4, 24);
      place("BRAG", 3, 3, 8, true); place("HULK", 2, 5, 11);
      place("PIP", 1, 1, 9); place("OTTO", 4, 4, 6, true); place("EEL", 8, 6, 12);
      state.result = "victory";
      state.phase = "over";
      state.moveRange = null;
      state.selectedId = null;
      state.hint = "The storm bell rings. The floodgate held — the city stays dry.";
      state.log = ["Six rounds held. The raiders retreat with the ebb."];
    }
    window.TB_STATE = state;
  }

  /* ---- input wiring ---- */
  function canvasPos(evt) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (evt.clientX - rect.left) * TB.LAYOUT.W / rect.width,
      y: (evt.clientY - rect.top) * TB.LAYOUT.H / rect.height,
    };
  }
  canvas.addEventListener("click", function (evt) {
    var p = canvasPos(evt);
    TB.handleClick(state, p.x, p.y, api);
  });
  canvas.addEventListener("mousemove", function (evt) {
    var p = canvasPos(evt);
    TB.handleHover(state, p.x, p.y);
  });
  window.addEventListener("keydown", function (evt) {
    if (evt.key === "Tab" || evt.key === " ") evt.preventDefault();
    TB.handleKey(state, evt.key, api);
  });

  /* ---- boot + render loop ---- */
  var params = new URLSearchParams(window.location.search);
  var shot = Number(params.get("shot") || 0);
  if (shot >= 1 && shot <= 4) setupShot(shot);
  else newBattle(0, "Captain", false);

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
    state.units.forEach(function (u) {
      u.px += (u.x - u.px) * Math.min(1, dt * 9);
      u.py += (u.y - u.py) * Math.min(1, dt * 9);
      if (Math.abs(u.x - u.px) < 0.01) u.px = u.x;
      if (Math.abs(u.y - u.py) < 0.01) u.py = u.y;
      if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 3);
    });
    if (!state.freezeFloaters) {
      state.floaters = state.floaters.filter(function (f) { return state.time - f.born < f.life; });
      state.effects = state.effects.filter(function (f) { return state.time - f.born < f.life; });
    }
    TB.drawScene(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
