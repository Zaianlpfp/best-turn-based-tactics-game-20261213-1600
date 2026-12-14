/* enemy-ai.js — how the crystal beetles think.
   planEnemyTurn scores every reachable tile \u00d7 every attackable target
   with the same forecast the player sees, so the AI is strong for
   legible reasons: it takes kills, hunts your Honeycap and Sparkcap,
   keeps cover, and Skitters seek mycelium while everyone else avoids
   ending a turn SPORED next to Lux. enemyIntent is the telegraph. */
window.TB = window.TB || {};

TB.scoreEnemyAction = function scoreEnemyAction(state, unit, dest, target) {
  var terr = TB.terrainAt(state, dest.x, dest.y);
  var score = terr.def * 3 + terr.cover * 0.12 + terr.rangeBonus * 4;
  var heroes = TB.aliveHeroes(state);
  var nearest = Math.min.apply(null, heroes.map(function (h) {
    return Math.abs(dest.x - h.x) + Math.abs(dest.y - h.y);
  }));
  score -= nearest * 1.1;
  if (TB.isWater(state, dest.x, dest.y)) {
    if (unit.cls === "diver") score += 14;
    else {
      score -= 10;
      var stormAlive = heroes.some(function (h) { return h.cls === "storm"; });
      if (stormAlive) score -= 12; /* do not gift Lux a SPORED target */
    }
  }
  if (target) {
    var keep = { x: unit.x, y: unit.y, wet: unit.wet };
    unit.x = dest.x; unit.y = dest.y;
    unit.wet = unit.cls !== "diver" && TB.isWater(state, dest.x, dest.y) ? true : keep.wet;
    var f = TB.forecastAttack(state, unit, target);
    unit.x = keep.x; unit.y = keep.y; unit.wet = keep.wet;
    score += f.dmg * (f.hit / 100) * 4;
    if (f.kill) score += 60;
    if (target.cls === "medic" || target.cls === "storm") score += 16;
    if (target.side === "citizen") score += 8;
    if (f.counter) score -= f.counter.dmg * (f.counter.hit / 100) * 2.2;
    score += (target.maxHp - target.hp) * 0.35;
  }
  if (state.difficulty === "Rotlord") score *= 1.15;
  return score;
};

TB.planEnemyTurn = function planEnemyTurn(state, unit) {
  var range = TB.computeMoveRange(state, unit);
  var targets = state.units.filter(function (e) {
    return e.hp > 0 && !e.rescued && (e.side === "hero" || e.side === "citizen");
  });
  var noise = state.difficulty === "Sprout" ? 26 : state.difficulty === "Rotlord" ? 1.5 : 7;
  var best = null;
  range.forEach(function (dest) {
    var reachable = targets.filter(function (t) {
      return TB.canAttackFrom(state, unit, dest.x, dest.y, t);
    });
    if (!reachable.length) {
      var s = TB.scoreEnemyAction(state, unit, dest, null) + (Math.random() - 0.5) * noise;
      if (!best || s > best.score) best = { dest: dest, target: null, score: s };
    } else {
      reachable.forEach(function (t) {
        var s = TB.scoreEnemyAction(state, unit, dest, t) + (Math.random() - 0.5) * noise;
        if (!best || s > best.score) best = { dest: dest, target: t, score: s };
      });
    }
  });
  return best;
};

/* Telegraph: who this enemy is hunting, and whether it would be lethal.
   Rendered as an intent icon + dashed arrow over the board. */
TB.enemyIntent = function enemyIntent(state, unit) {
  var heroes = TB.aliveHeroes(state);
  if (!heroes.length) return null;
  var best = null;
  heroes.forEach(function (h) {
    var d = TB.distance(unit, h);
    var soft = (h.cls === "medic" || h.cls === "storm") ? 2 : 0;
    var score = d - soft + h.hp * 0.04;
    if (!best || score < best.score) best = { target: h, score: score, dist: d };
  });
  var reach = TB.CLASSES[unit.cls].move + TB.CLASSES[unit.cls].range[1];
  var lethal = best.dist <= reach &&
    TB.forecastAttack(state, unit, best.target).dmg >= best.target.hp;
  return { target: best.target, lethal: lethal, inReach: best.dist <= reach };
};
