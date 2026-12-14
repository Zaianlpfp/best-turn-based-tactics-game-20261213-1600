/* input-orders.js — mouse and keyboard orders.
   Click a glowcap to select (cyan outlines = move range), click a cyan
   tile to move (yellow arrow previews the path), click a red-bracketed
   beetle to attack with the forecast you already saw. Ability button
   arms the ★ power, then click its violet-bracketed target.
   Keys: Tab cycle glowcaps · 1–5 select · A ability · Enter confirm
   attack · E end turn · U undo · Esc cancel · M mute. */
window.TB = window.TB || {};

TB.tileFromPixel = function tileFromPixel(x, y) {
  var L = TB.LAYOUT;
  var tx = Math.floor((x - L.boardX) / L.tileW);
  var ty = Math.floor((y - L.boardY) / L.tileH);
  return TB.inBoard(tx, ty) ? { x: tx, y: ty } : null;
};

TB.handleClick = function handleClick(state, x, y, api) {
  for (var i = state.buttons.length - 1; i >= 0; i--) {
    var b = state.buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (!b.disabled) api.onButton(b.id);
      return;
    }
  }
  if (state.phase !== "player" || state.result) return;
  var tile = TB.tileFromPixel(x, y);
  if (!tile) return;
  var clicked = TB.unitAt(state, tile.x, tile.y);
  var selected = state.selectedId ? TB.unitById(state, state.selectedId) : null;
  var selectedHero = selected && selected.side === "hero" && !selected.acted ? selected : null;

  if (selectedHero && state.abilityArmed) {
    var targets = TB.abilityTargets(state, selectedHero);
    if (clicked && targets.some(function (t) { return t.id === clicked.id; })) {
      api.useAbilityOn(selectedHero, clicked);
      return;
    }
    if (selectedHero.cls === "keeper") { api.useAbilityOn(selectedHero, null); return; }
    state.abilityArmed = false;
    state.hint = "Ability cancelled. Click a red-bracketed beetle to attack, or Wait.";
    return;
  }
  if (clicked && clicked.side === "hero") {
    if (!clicked.acted) api.selectUnit(clicked);
    else { state.hint = clicked.name + " has already acted this round (✓)."; TB.playSound(state, "click"); }
    return;
  }
  if (clicked && clicked.side === "enemy") {
    state.forecastTargetId = clicked.id;
    if (selectedHero && TB.attackableTargets(state, selectedHero).some(function (t) { return t.id === clicked.id; })) {
      api.attackWith(selectedHero, clicked);
    } else if (selectedHero) {
      state.hint = clicked.name + " is out of " + selectedHero.name + "'s range — move into the cyan outlines first, or check the forecast.";
      TB.playSound(state, "click");
    } else {
      api.selectUnit(clicked);
    }
    return;
  }
  if (clicked && clicked.side === "citizen") {
    state.hint = "End a glowcap's move beside " + clicked.name + " to rescue them.";
    return;
  }
  if (selectedHero && !selectedHero.moved && state.moveRange) {
    var dest = state.moveRange.get(TB.key(tile.x, tile.y));
    if (dest && (dest.x !== selectedHero.x || dest.y !== selectedHero.y)) {
      api.moveUnitTo(selectedHero, dest);
      return;
    }
  }
  if (selectedHero && selectedHero.moved) {
    state.hint = selectedHero.name + " already moved — attack a red bracket, use ★ ability, or Wait ✓.";
  }
};

TB.handleHover = function handleHover(state, x, y) {
  var tile = TB.tileFromPixel(x, y);
  state.hoverTile = tile;
  state.hoverPath = null;
  if (!tile) return;
  var selected = state.selectedId ? TB.unitById(state, state.selectedId) : null;
  if (selected && selected.side === "hero" && !selected.moved && state.moveRange) {
    var dest = state.moveRange.get(TB.key(tile.x, tile.y));
    if (dest) state.hoverPath = dest.path;
  }
  var hovered = TB.unitAt(state, tile.x, tile.y);
  if (hovered && hovered.side === "enemy" && selected && selected.side === "hero") {
    state.forecastTargetId = hovered.id;
  }
};

TB.handleKey = function handleKey(state, key, api) {
  if (key === "Tab") {
    var ready = TB.aliveHeroes(state).filter(function (h) { return !h.acted; });
    if (!ready.length) return;
    var idx = ready.findIndex(function (h) { return h.id === state.selectedId; });
    api.selectUnit(ready[(idx + 1) % ready.length]);
  } else if (key >= "1" && key <= "5") {
    var heroes = TB.aliveHeroes(state);
    var h = heroes[Number(key) - 1];
    if (h && !h.acted) api.selectUnit(h);
  } else if (key === "e" || key === "E") api.onButton("endturn");
  else if (key === "a" || key === "A") api.onButton("ability");
  else if (key === "u" || key === "U") api.onButton("undo");
  else if (key === "m" || key === "M") api.onButton("mute");
  else if (key === "Escape") {
    state.abilityArmed = false;
    state.forecastTargetId = null;
    state.hint = "Cancelled. Click a glowcap to give orders.";
  } else if (key === "Enter") {
    var selected = state.selectedId ? TB.unitById(state, state.selectedId) : null;
    var target = state.forecastTargetId ? TB.unitById(state, state.forecastTargetId) : null;
    if (selected && selected.side === "hero" && !selected.acted && target &&
        TB.attackableTargets(state, selected).some(function (t) { return t.id === target.id; })) {
      api.attackWith(selected, target);
    } else if (selected && selected.side === "hero" && !selected.acted) {
      api.onButton("wait");
    }
  }
};
