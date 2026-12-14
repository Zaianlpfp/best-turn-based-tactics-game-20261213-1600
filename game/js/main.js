/* main.js — game flow: selection, orders, the enemy phase, round and
   spore-creep bookkeeping, campaign progression, and the deterministic
   ?shot=1..4 poses used for the entry screenshots (real game states,
   arranged mid-battle so the cover shows the actual systems). */
window.TB = window.TB || {};

(function () {
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var DIFFICULTIES = ["Sprout", "Captain", "Rotlord"];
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
      TB.addLog(state, result === "victory" ? "Victory — the grove glows on!" : "Defeat — the rot takes the grove.");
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
      ? unit.name + " (" + TB.CLASSES[unit.cls].name + "): click a cyan-outlined tile to move, a red-bracketed beetle to attack, or ★ " + TB.CLASSES[unit.cls].ability + "."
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
      state.hint = "All glowcaps have acted. Press END TURN (E) — mind the dashed intent arrows and the spore-creep timer.";
    }
    refreshSelection();
  }

  function moveUnitTo(unit, dest) {
    unit.x = dest.x; unit.y = dest.y;
    unit.moved = true;
    TB.playSound(state, "move");
    if (TB.isWater(state, unit.x, unit.y)) {
      TB.addFloater(state, unit.x, unit.y, "ROOT NETWORK +2 \u{1F344}", "#67e8f9", true);
      TB.addLog(state, unit.name + " roots into the mycelium — +2 dmg, and grows next round.");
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
        if (TB.markWetIfInWater(state, unit)) TB.addFloater(state, unit.x, unit.y, "SPORED! \u2726", "#e879f9", false);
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
    /* The Rotmaw Queen calls the rot early every third round. */
    var vex = state.units.find(function (u) { return u.cls === "boss" && u.hp > 0; });
    if (vex && state.round % 3 === 0) {
      state.tideTimer = Math.max(0, state.tideTimer - 1);
      TB.addFloater(state, vex.x, vex.y, "ROT CALL! \u{1FAB2}", "#f87171", true);
      TB.addLog(state, "The Rotmaw Queen calls the rot — the creep comes early!");
    }
    /* GROWTH: glowcaps rooted in mycelium grow a size each round. */
    TB.aliveHeroes(state).forEach(function (h) {
      if (TB.isWater(state, h.x, h.y) && h.growth < 2) {
        h.growth++;
        TB.addFloater(state, h.x, h.y, "GREW! \u{1F331}\u00d7" + h.growth, "#a3e635", true);
      }
    });
    state.tideTimer--;
    if (state.tideTimer <= 0) {
      TB.applyTideRise(state);
      TB.playSound(state, "tide");
      state.shake = 6;
      state.units.forEach(function (u) {
        if (u.side === "citizen" && u.hp > 0 && !u.rescued && TB.isWater(state, u.x, u.y)) {
          u.hp = Math.max(0, u.hp - 3);
          TB.addFloater(state, u.x, u.y, "SPORE-CHOKED −3!", "#f87171", true);
        }
      });
    }
    TB.spawnReinforcements(state);
    if (checkEnd()) return;
    TB.addLog(state, "Round " + state.round + " — glowcaps to act. Spore creep spreads in " + state.tideTimer + ".");
    var first = TB.aliveHeroes(state)[0];
    if (first) selectUnit(first);
    refreshSelection();
  }

  function endTurn() {
    if (state.phase !== "player" || state.result) return;
    state.phase = "enemy";
    state.abilityArmed = false;
    state.moveRange = null;
    state.hint = "Beetles move in turn-order. Watch who they hunt…";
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
  function place(name, x, y, hp, wet, acted, growth) {
    var u = state.units.find(function (z) { return z.name === name; });
    if (!u) return null;
    u.x = x; u.y = y; u.px = x; u.py = y;
    if (hp) u.hp = hp;
    u.wet = !!wet; u.acted = !!acted; u.growth = growth || 0;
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
      place("BRYN", 5, 3, 30, false, false, 1); place("LUX", 6, 2, 17, false, false, 2);
      place("PIA", 6, 5, 20, false, false, 1); place("THORN", 4, 6, 19, false, true, 0);
      place("UMA", 3, 3, 24, false, false, 1);
      place("KRAG", 7, 3, 13, true); place("VESK", 9, 5, 21);
      place("SKIT", 9, 1, 16, false, true); place("BORO", 8, 4); place("MITE", 7, 6, 19, false, true);
      var lux = state.units.find(function (u) { return u.name === "LUX"; });
      var krag = state.units.find(function (u) { return u.name === "KRAG"; });
      state.selectedId = lux.id; state.forecastTargetId = krag.id;
      state.hint = "KRAG is SPORED — Lux (GROWN \u00d72, root network) bloomshocks for +6. Red bracket = exact forecast.";
      state.log = ["BRYN cap-slammed KRAG into the mycelium — he is SPORED!", "Spore creep spreads next round. The grove is growing."];
      lux.moved = true; /* already rooted in place: clean hero board */
      refreshSelection();
      state.forecastTargetId = krag.id;
      state.hoverTile = { x: 7, y: 3 };
    } else if (n === 2) {
      newBattle(0, "Captain", true); state.freezeFloaters = true;
      applyFloodBatches(1);
      state.round = 4; state.morale = 82; state.tideTimer = 2;
      place("BRYN", 5, 5, 30, false, false, 1); place("LUX", 6, 2, 17, false, false, 2);
      place("PIA", 4, 4, 20, false, false, 1); place("THORN", 5, 6, 18, false, false, 0);
      place("UMA", 3, 2, 24, false, false, 2);
      place("KRAG", 7, 3, 9, true); place("VESK", 7, 4, 12, true);
      place("BORO", 8, 5, 15, true); place("SKIT", 9, 1, 16); place("MITE", 7, 6, 14, true);
      var lux2 = state.units.find(function (u) { return u.name === "LUX"; });
      var krag2 = state.units.find(function (u) { return u.name === "KRAG"; });
      var vesk = state.units.find(function (u) { return u.name === "VESK"; });
      var boro = state.units.find(function (u) { return u.name === "BORO"; });
      var skit = state.units.find(function (u) { return u.name === "SKIT"; });
      var mite = state.units.find(function (u) { return u.name === "MITE"; });
      state.selectedId = lux2.id; state.forecastTargetId = krag2.id;
      state.effects = [
        { kind: "lightning", fromId: lux2.id, toId: krag2.id, born: 0, life: 9999 },
        { kind: "lightning", fromId: krag2.id, toId: vesk.id, born: 0, life: 9999 },
        { kind: "lightning", fromId: vesk.id, toId: boro.id, born: 0, life: 9999 },
        { kind: "lightning", fromId: boro.id, toId: mite.id, born: 0, life: 9999 },
      ];
      TB.addFloater(state, krag2.x, krag2.y, "SPORED + BLOOMSHOCK +6 \u26a1", "#fde047", true);
      TB.addFloater(state, vesk.x, vesk.y, "ARC −7 \u26a1", "#fde047", true);
      TB.addFloater(state, boro.x, boro.y, "ARC −7 \u26a1", "#fde047", true);
      TB.addFloater(state, skit.x, skit.y + 0.62, "MISS — cover!", "#e2e8f0", true);
      TB.addFloater(state, mite.x - 0.62, mite.y + 0.55, "BLOOM! \u{1F338}", "#e879f9", true);
      state.hint = "Bloomshock arcs through every SPORED beetle. Dust the board first — then strike once, and the fallen BLOOM.";
      state.log = ["LUX unleashes Bloomshock — it arcs KRAG \u2192 VESK \u2192 BORO \u2192 MITE!", "THORN's tendril misses SKIT behind the crystals (cover −20%)."];
      refreshSelection();
      state.forecastTargetId = krag2.id;
    } else if (n === 3) {
      newBattle(2, "Captain", true); state.freezeFloaters = true;
      applyFloodBatches(2);
      state.round = 5; state.morale = 64; state.tideTimer = 1; state.rescued = 1;
      place("BRYN", 4, 4, 30, false, false, 2); place("LUX", 3, 3, 17, false, false, 1);
      place("PIA", 2, 4, 20, false, false, 1); place("THORN", 6, 3, 22, false, false, 1);
      place("UMA", 1, 3, 24, false, false, 2);
      place("ROTMAW", 9, 2, 38); place("KRAG", 7, 2, 20); place("SKIT", 10, 1);
      place("MITE", 6, 6); place("BORO", 7, 5, 17, true); place("VESK", 9, 4, 22);
      var bud = state.units.find(function (u) { return u.name === "BUD"; });
      if (bud) bud.rescued = true;
      var thorn = state.units.find(function (u) { return u.name === "THORN"; });
      var rotmaw = state.units.find(function (u) { return u.name === "ROTMAW"; });
      state.selectedId = thorn.id; state.forecastTargetId = rotmaw.id;
      state.hint = "The ROTMAW QUEEN calls the rot early every 3rd round. Rescue FERN and PIP from the beetles.";
      state.log = ["PIA rescued BUD (1/3).", "ROTMAW: \u201cThe rot keeps my schedule.\u201d"];
      refreshSelection();
      state.forecastTargetId = rotmaw.id;
    } else if (n === 4) {
      newBattle(1, "Captain", true); state.freezeFloaters = true;
      applyFloodBatches(2);
      state.round = 6; state.morale = 88; state.tideTimer = 2;
      state.kills = 4; state.damageDealt = 96; state.blooms = 3;
      place("BRYN", 7, 3, 22, false, false, 2); place("LUX", 6, 5, 14, false, false, 2);
      place("PIA", 8, 4, 18, false, false, 1); place("THORN", 6, 2, 20, false, false, 1);
      place("UMA", 7, 4, 24, false, false, 2);
      place("KRAG", 3, 3, 8, true); place("GORG", 2, 5, 11);
      place("SKIT", 1, 1, 9); place("BORO", 4, 4, 6, true); place("MITE", 8, 6, 12);
      state.result = "victory";
      state.phase = "over";
      state.moveRange = null;
      state.selectedId = null;
      state.hint = "Dawn spores drift down. The Mother Tree held — the grove glows on.";
      state.log = ["Six rounds held. The beetles retreat into the dark."];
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
