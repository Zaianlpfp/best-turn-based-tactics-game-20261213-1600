/* combat-forecast.js — every number the player sees before committing,
   and the resolution that honours those numbers exactly.
   forecastAttack is pure: hit %, damage, HP after, counterattack and the
   human-readable reasons ("Cover \u221220% hit", "SPORED + Bloomshock = +6",
   "GROWN \u00d72 +2", "Root network +2"). resolveAttack rolls against that
   same forecast, so a miss always explains itself with a floating
   "MISS — cover!" instead of silence. */
window.TB = window.TB || {};

TB.flankBonus = function flankBonus(state, attacker, defender) {
  var flanked = state.units.some(function (o) {
    return o.hp > 0 && !o.rescued && o.side === attacker.side && o.id !== attacker.id &&
      TB.distance(o, defender) === 1;
  });
  return flanked ? 2 : 0;
};

TB.forecastAttack = function forecastAttack(state, attacker, defender) {
  var aCls = TB.CLASSES[attacker.cls], dCls = TB.CLASSES[defender.cls];
  var aTerr = TB.terrainAt(state, attacker.x, attacker.y);
  var dTerr = TB.terrainAt(state, defender.x, defender.y);
  var reasons = [];

  var hit = 90;
  if (dTerr.cover > 0) { hit -= dTerr.cover; reasons.push("Cover −" + dTerr.cover + "% hit"); }
  if (aTerr.rangeBonus > 0) { hit += 10; reasons.push("High ground +1 range, +10% hit"); }
  if (defender.wet) { hit += 5; reasons.push("Target SPORED +5% hit"); }
  if (TB.isWater(state, defender.x, defender.y) && defender.cls === "diver") {
    hit -= 10; reasons.push("Skitter in spores −10% hit");
  }
  hit = Math.max(35, Math.min(100, hit));

  var atk = aCls.atk;
  /* Signature bonuses first, so the forecast card's top reasons are the
     theme mechanics: SPORED combo, GROWTH size, ROOT NETWORK. */
  var wetCombo = attacker.cls === "storm" && defender.wet;
  if (wetCombo) { atk += 6; reasons.push("SPORED + Bloomshock = +6 dmg \u26a1"); }
  if (attacker.side === "hero" && attacker.growth > 0) {
    atk += attacker.growth;
    reasons.push("GROWN \u00d7" + attacker.growth + " (bigger cap) +" + attacker.growth + " dmg");
  }
  if (attacker.side === "hero" && TB.isWater(state, attacker.x, attacker.y)) {
    atk += 2; reasons.push("Root network +2 dmg \u{1F344}");
  }
  var flank = TB.flankBonus(state, attacker, defender);
  if (flank) { atk += flank; reasons.push("Flanking ally +" + flank + " dmg"); }
  if (attacker.side === "hero" && state.morale >= 75) { atk += 1; reasons.push("Bloom high +1 atk"); }
  if (attacker.cls === "diver" && TB.isWater(state, attacker.x, attacker.y)) {
    atk += 3; reasons.push("Skitter in spores +3 atk");
  }
  var def = dCls.def + dTerr.def;
  if (attacker.cls === "raider") { def = Math.max(0, def - 2); reasons.push("Crystal jaws ignore 2 defence"); }
  if (dTerr.def > 0) reasons.push(TB.tileChar(state, defender.x, defender.y) === "H" ? "High ground +1 def" : "Cover +2 def");
  if (dTerr.def < 0) reasons.push("Standing in mycelium −1 def");

  var dmg = Math.max(1, atk - def);
  var defHpAfter = Math.max(0, defender.hp - dmg);

  var counter = null;
  if (defHpAfter > 0 && TB.canAttackFrom(state, defender, defender.x, defender.y, attacker)) {
    var cHit = Math.max(30, hit - 15);
    var cDmg = Math.max(1, Math.floor((dCls.atk - (aCls.def + aTerr.def)) * 0.7));
    counter = { hit: cHit, dmg: cDmg, atkHpAfter: Math.max(0, attacker.hp - cDmg) };
  }
  return {
    hit: hit, dmg: dmg, defHpAfter: defHpAfter, kill: defHpAfter <= 0,
    counter: counter, reasons: reasons, wetCombo: wetCombo,
  };
};

TB.rollHit = function rollHit(state, hitPercent) {
  var roll = (state.rng ? state.rng() : Math.random()) * 100;
  return roll < hitPercent;
};

TB.applyDamage = function applyDamage(state, source, target, dmg, label) {
  target.hp = Math.max(0, target.hp - dmg);
  target.flash = 1;
  if (source && source.side === "hero") state.damageDealt += dmg;
  TB.addFloater(state, target.x, target.y, (label || "") + "−" + dmg, "#fca5a5", dmg >= 10);
  if (target.side === "hero" && target.growth > 0 && dmg >= 8 && target.hp > 0) {
    target.growth--;
    TB.addFloater(state, target.x, target.y, "SHRUNK! \u{1F331}\u00d7" + target.growth, "#fca5a5", false);
  }
  if (target.hp <= 0) {
    TB.addFloater(state, target.x, target.y, target.name + " DOWN!", "#fbbf24", true);
    /* BLOOM: a SPORED beetle that dies bursts into a new mushroom —
       its tile becomes mycelium and neighbours get dusted. The network
       literally grows where you win. */
    if (target.side === "enemy" && target.wet && TB.tileChar(state, target.x, target.y) !== "G" &&
        TB.tileChar(state, target.x, target.y) !== "#") {
      state.grid[target.y][target.x] = "~";
      state.blooms++;
      TB.addFloater(state, target.x, target.y, "BLOOM! \u{1F338} new mycelium", "#e879f9", true);
      TB.addLog(state, target.name + " blooms where it fell — the mycelium grows!");
      state.units.forEach(function (e) {
        if (e.hp > 0 && e.side === "enemy" && e.id !== target.id && !e.wet && TB.distance(e, target) === 1) {
          e.wet = true;
          TB.addFloater(state, e.x, e.y, "SPORED!", "#e879f9", false);
        }
      });
    }
    TB.addLog(state, target.name + " (" + TB.CLASSES[target.cls].name + ") is down.");
    if (target.side === "enemy") {
      state.kills++;
      state.morale = Math.min(100, state.morale + 8);
    }
    if (target.side === "hero") state.morale = Math.max(0, state.morale - 15);
  }
  return target.hp <= 0;
};

/* Resolve one attack exactly as forecast. Misses say why. */
TB.resolveAttack = function resolveAttack(state, attacker, defender) {
  var f = TB.forecastAttack(state, attacker, defender);
  var events = { forecast: f, hit: false, killed: false, counterHit: false };
  state.effects.push({ kind: "strike", fromId: attacker.id, toId: defender.id, born: state.time, life: 0.45, color: TB.CLASSES[attacker.cls].color });
  if (!TB.rollHit(state, f.hit)) {
    var dTerr = TB.terrainAt(state, defender.x, defender.y);
    var why = dTerr.cover > 0 ? "MISS — cover!" : (defender.cls === "diver" && TB.isWater(state, defender.x, defender.y) ? "MISS — it skittered!" : "MISS!");
    TB.addFloater(state, defender.x, defender.y, why, "#e2e8f0", true);
    TB.addLog(state, attacker.name + " attacks " + defender.name + " — " + why + " (" + f.hit + "% to hit)");
    return events;
  }
  events.hit = true;
  if (f.wetCombo) {
    state.effects.push({ kind: "lightning", fromId: attacker.id, toId: defender.id, born: state.time, life: 0.7 });
    TB.addFloater(state, defender.x, defender.y, "SPORED + BLOOMSHOCK +6 \u26a1", "#fde047", true);
  }
  events.killed = TB.applyDamage(state, attacker, defender, f.dmg);
  TB.addLog(state, attacker.name + " hits " + defender.name + " for " + f.dmg + (events.killed ? " — KILL!" : " (" + defender.hp + " HP left)"));
  if (attacker.cls === "sapper" && !events.killed) {
    var dx = Math.sign(defender.x - attacker.x), dy = Math.sign(defender.y - attacker.y);
    if (Math.abs(defender.x - attacker.x) >= Math.abs(defender.y - attacker.y)) dy = 0; else dx = 0;
    var shove = TB.pushUnit(state, defender, dx, dy, 1);
    if (shove.moved) TB.addFloater(state, defender.x, defender.y, shove.inWater ? "SHOVED INTO THE SPORES!" : "SHOVED!", "#fdba74", true);
  }
  if (!events.killed && f.counter && TB.rollHit(state, f.counter.hit)) {
    events.counterHit = true;
    TB.applyDamage(state, defender, attacker, f.counter.dmg, "counter ");
    TB.addLog(state, defender.name + " counters for " + f.counter.dmg + ".");
  }
  return events;
};

/* Bloomshock: the SPORED combo in full. Primary target takes the zap
   (+6 if SPORED); every adjacent SPORED enemy arcs for 7 more. Bare
   boards fizzle — positioning and push/pull set this up. */
TB.applyWetLightningCombo = function applyWetLightningCombo(state, caster, target) {
  var primary = target.wet ? 13 : 7;
  state.effects.push({ kind: "lightning", fromId: caster.id, toId: target.id, born: state.time, life: 0.9 });
  if (target.wet) TB.addFloater(state, target.x, target.y, "SPORED + BLOOMSHOCK +6 \u26a1", "#fde047", true);
  TB.applyDamage(state, caster, target, primary);
  var arced = [];
  state.units.forEach(function (e) {
    if (e.hp > 0 && e.side === "enemy" && e.id !== target.id && e.wet && TB.distance(e, target) === 1) {
      state.effects.push({ kind: "lightning", fromId: target.id, toId: e.id, born: state.time, life: 0.9 });
      TB.addFloater(state, e.x, e.y, "ARC −7 \u26a1", "#fde047", true);
      TB.applyDamage(state, caster, e, 7);
      arced.push(e);
    }
  });
  TB.addLog(state, caster.name + " unleashes Bloomshock on " + target.name + " (" + primary + " dmg" +
    (arced.length ? ", arcs to " + arced.length + " SPORED foe(s)" : ", no SPORED neighbours to arc to") + ").");
  return { primary: primary, arced: arced };
};

/* The five glowcap abilities. Each is a positioning tool first and a
   damage tool second — that is the game's whole argument. */
TB.useAbility = function useAbility(state, unit, target) {
  var cls = TB.CLASSES[unit.cls];
  if (unit.cd > 0) return { ok: false, msg: cls.ability + " recharging (" + unit.cd + ")" };
  if (unit.cls === "keeper") {
    state.tideTimer += 2;
    state.gateDelay += 2;
    TB.aliveHeroes(state).forEach(function (h) { if (h.growth < 2) h.growth++; });
    TB.addFloater(state, unit.x, unit.y, "MOTHER PULSE! \u{1F331} all GROW", "#fde047", true);
    TB.addLog(state, unit.name + " pulses the Mother Tree. Spore creep delayed 2 rounds; every glowcap grows +1.");
  } else if (unit.cls === "medic") {
    if (!target) return { ok: false, msg: "Pick an ally to feed" };
    var healed = Math.min(11, target.maxHp - target.hp);
    target.hp += healed;
    if (target.growth < 2) target.growth++;
    TB.addFloater(state, target.x, target.y, "+" + healed + " HP · GREW \u{1F331}\u00d7" + target.growth, "#4ade80", true);
    TB.addLog(state, unit.name + " feeds " + target.name + " honey (+" + healed + " HP, grows to \u00d7" + target.growth + ").");
  } else if (unit.cls === "storm") {
    if (!target) return { ok: false, msg: "Pick a target to zap" };
    TB.applyWetLightningCombo(state, unit, target);
  } else if (unit.cls === "warden") {
    if (!target) return { ok: false, msg: "Pick an adjacent enemy to shove" };
    var dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
    if (Math.abs(target.x - unit.x) >= Math.abs(target.y - unit.y)) dy = 0; else dx = 0;
    var shove = TB.pushUnit(state, target, dx, dy, 2);
    var dmg = 4 + (shove.inWater ? 4 : 0) + (shove.slammed ? 3 : 0);
    TB.addFloater(state, target.x, target.y,
      shove.inWater ? "INTO THE MYCELIUM! SPORED!" : (shove.slammed ? "SLAMMED!" : "SHOVED!"), "#5eead4", true);
    TB.applyDamage(state, unit, target, dmg);
    TB.addLog(state, unit.name + " cap-slams " + target.name + " (" + dmg + " dmg" + (shove.inWater ? ", spored" : "") + ").");
  } else if (unit.cls === "harpoon") {
    if (!target) return { ok: false, msg: "Pick an enemy to drag" };
    var drag = TB.pullUnit(state, target, unit, 2);
    var hdmg = 5 + (drag.inWater ? 3 : 0);
    TB.addFloater(state, target.x, target.y, drag.inWater ? "DRAGGED INTO SPORES! SPORED!" : "DRAGGED!", "#fdba74", true);
    TB.applyDamage(state, unit, target, hdmg);
    TB.addLog(state, unit.name + " tendril-drags " + target.name + " (" + hdmg + " dmg, pulled " + drag.moved + " tiles).");
  } else {
    return { ok: false, msg: "No ability" };
  }
  unit.cd = cls.abilityCd;
  return { ok: true, msg: cls.ability + "!" };
};

/* Which units an armed ability may target right now. */
TB.abilityTargets = function abilityTargets(state, unit) {
  var r = TB.CLASSES[unit.cls].abilityRange;
  return state.units.filter(function (e) {
    if (e.hp <= 0 || e.rescued || e.id === unit.id) return false;
    var d = TB.distance(unit, e);
    if (d < r[0] || d > r[1]) return false;
    if (unit.cls === "medic") return e.side === "hero";
    return e.side === "enemy";
  });
};
