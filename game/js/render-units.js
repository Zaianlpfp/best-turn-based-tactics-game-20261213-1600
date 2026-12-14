/* render-units.js — characters, HUD and the forecast card.
   Every class is a different silhouette in a different saturated colour
   (shield, storm hat, medic cross, harpoon, gate key, horns, sling,
   keg, dive fin, captain's tricorn) with a name plate and HP bar, so
   the board reads at thumbnail size. The turn-order strip is permanent:
   initiative order, active unit highlighted, spent units dimmed. */
window.TB = window.TB || {};

TB.wrapText = function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  var words = String(text).split(" "), line = "", lines = 0;
  for (var i = 0; i < words.length; i++) {
    var test = line ? line + " " + words[i] : words[i];
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH); lines++;
      if (maxLines && lines >= maxLines) return lines;
      line = words[i];
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, y + lines * lineH); lines++; }
  return lines;
};

TB.drawButton = function drawButton(ctx, state, id, x, y, w, h, label, opts) {
  opts = opts || {};
  state.buttons.push({ id: id, x: x, y: y, w: w, h: h, disabled: !!opts.disabled });
  ctx.fillStyle = opts.disabled ? "#334155" : (opts.color || "#0e7490");
  TB.roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = opts.disabled ? "#475569" : "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = opts.disabled ? "#94a3b8" : "#fff";
  ctx.font = "900 " + (opts.fontSize || 16) + "px system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = "alphabetic";
};

/* One character, drawn from shapes. (cx, cy) is the feet centre. */
TB.drawUnitSprite = function drawUnitSprite(ctx, state, unit, cx, cy, scale) {
  var cls = TB.CLASSES[unit.cls];
  var s = (scale || 1) * (unit.cls === "boss" ? 1.28 : 1);
  var bob = Math.sin(state.time * 3 + unit.id * 1.7) * 1.6;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(s, s);
  /* team ring + shadow */
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(0, 2, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === "hero" ? "#22d3ee" : unit.side === "enemy" ? "#ef4444" : "#facc15";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 2, 26, 9, 0, 0, Math.PI * 2); ctx.stroke();
  if (unit.cls === "boss") { /* cape */
    ctx.fillStyle = "#450a0a";
    ctx.beginPath(); ctx.moveTo(-16, -44); ctx.lineTo(-30, 2); ctx.lineTo(30, 2); ctx.lineTo(16, -44);
    ctx.closePath(); ctx.fill();
  }
  /* body */
  ctx.fillStyle = cls.color;
  TB.roundRect(ctx, -15, -38, 30, 38, 9); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = cls.dark; ctx.fillRect(-15, -12, 30, 6);
  /* head */
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(0, -48, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(120,72,20,0.6)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = "#1f2937";
  ctx.beginPath(); ctx.arc(-4.5, -48, 1.9, 0, Math.PI * 2); ctx.arc(4.5, -48, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#1f2937"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, -43, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

  if (unit.cls === "warden") {
    ctx.fillStyle = "#0f766e"; TB.roundRect(ctx, -24, -42, 34, 44, 8); ctx.fill();
    ctx.strokeStyle = "#ccfbf1"; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = "#5eead4"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-18, -22);
    ctx.quadraticCurveTo(-11, -30, -4, -22); ctx.quadraticCurveTo(3, -14, 8, -22); ctx.stroke();
    ctx.fillStyle = "#134e4a"; ctx.beginPath(); ctx.arc(0, -56, 13, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#2dd4bf"; ctx.fillRect(-3, -74, 6, 12);
  } else if (unit.cls === "storm") {
    ctx.fillStyle = "#5b21b6";
    ctx.beginPath(); ctx.moveTo(-16, -54); ctx.lineTo(4, -92); ctx.lineTo(16, -54); ctx.closePath(); ctx.fill();
    ctx.fillRect(-19, -57, 38, 6);
    ctx.fillStyle = "#fde047"; ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("⚡", -1, -62);
    ctx.strokeStyle = "#78350f"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(18, -6); ctx.lineTo(24, -58); ctx.stroke();
    ctx.fillStyle = "#c4b5fd"; ctx.beginPath(); ctx.arc(24, -63, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ede9fe"; ctx.lineWidth = 2; ctx.stroke();
  } else if (unit.cls === "medic") {
    ctx.fillStyle = "#f8fafc"; TB.roundRect(ctx, -13, -64, 26, 12, 5); ctx.fill();
    ctx.fillStyle = "#dc2626"; ctx.fillRect(-2.5, -62, 5, 9); ctx.fillRect(-5, -59.5, 10, 4);
    ctx.fillStyle = "#fff"; ctx.fillRect(-3, -34, 6, 20); ctx.fillRect(-10, -27, 20, 6);
    ctx.fillStyle = "#166534"; TB.roundRect(ctx, 12, -22, 15, 15, 3); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillRect(17.5, -19, 4, 9); ctx.fillRect(15, -16.5, 9, 4);
  } else if (unit.cls === "harpoon") {
    ctx.fillStyle = "#9a3412"; ctx.beginPath(); ctx.arc(0, -55, 13, Math.PI, 0); ctx.fill();
    ctx.fillRect(8, -58, 12, 5);
    ctx.strokeStyle = "#57534e"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-22, -4); ctx.lineTo(26, -66); ctx.stroke();
    ctx.fillStyle = "#e7e5e4";
    ctx.beginPath(); ctx.moveTo(26, -66); ctx.lineTo(16, -64); ctx.lineTo(24, -54); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(20, -58); ctx.quadraticCurveTo(30, -34, 16, -14); ctx.stroke();
  } else if (unit.cls === "keeper") {
    ctx.fillStyle = "#854d0e"; TB.roundRect(ctx, -14, -66, 28, 11, 5); ctx.fill();
    ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(0, -60, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(22, -44, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -35); ctx.lineTo(22, -12);
    ctx.moveTo(22, -18); ctx.lineTo(30, -18); ctx.moveTo(22, -11); ctx.lineTo(29, -11); ctx.stroke();
  } else if (unit.cls === "raider") {
    ctx.strokeStyle = "#e7e5e4"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-11, -56); ctx.quadraticCurveTo(-24, -62, -22, -74); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11, -56); ctx.quadraticCurveTo(24, -62, 22, -74); ctx.stroke();
    ctx.fillStyle = "#7f1d1d"; ctx.beginPath(); ctx.arc(0, -55, 13, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = "#78350f"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(16, -8); ctx.lineTo(26, -46); ctx.stroke();
    ctx.fillStyle = "#d6d3d1";
    ctx.beginPath(); ctx.moveTo(26, -46); ctx.quadraticCurveTo(40, -40, 34, -24); ctx.lineTo(24, -30); ctx.closePath(); ctx.fill();
  } else if (unit.cls === "slinger") {
    ctx.fillStyle = "#9d174d";
    ctx.beginPath(); ctx.moveTo(-14, -46); ctx.quadraticCurveTo(0, -72, 14, -46); ctx.lineTo(10, -40); ctx.lineTo(-10, -40);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#f9a8d4"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(24, -52, 13, -0.6, 2.4); ctx.stroke();
    ctx.fillStyle = "#78716c"; ctx.beginPath(); ctx.arc(34, -62, 6, 0, Math.PI * 2); ctx.fill();
  } else if (unit.cls === "sapper") {
    ctx.fillStyle = "#713f12"; TB.roundRect(ctx, -28, -44, 20, 34, 7); ctx.fill();
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-28, -34); ctx.lineTo(-8, -34); ctx.moveTo(-28, -20); ctx.lineTo(-8, -20); ctx.stroke();
    ctx.fillStyle = "#fde047"; ctx.font = "900 14px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("✸", -18, -22);
    ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-18, -44); ctx.quadraticCurveTo(-12, -56, -6, -54); ctx.stroke();
    ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.arc(-5, -54, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#451a03"; TB.roundRect(ctx, -13, -63, 26, 9, 4); ctx.fill();
  } else if (unit.cls === "diver") {
    ctx.fillStyle = "#0369a1";
    ctx.beginPath(); ctx.moveTo(-4, -58); ctx.quadraticCurveTo(2, -80, 16, -78); ctx.quadraticCurveTo(8, -66, 8, -56);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#0c4a6e"; TB.roundRect(ctx, -13, -55, 26, 11, 5); ctx.fill();
    ctx.fillStyle = "#7dd3fc"; ctx.beginPath(); ctx.arc(-6, -49, 4.5, 0, Math.PI * 2); ctx.arc(6, -49, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(13, -50); ctx.lineTo(19, -68); ctx.stroke();
  } else if (unit.cls === "boss") {
    ctx.fillStyle = "#1c0a00";
    ctx.beginPath(); ctx.ellipse(0, -58, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
    TB.roundRect(ctx, -13, -74, 26, 17, 6); ctx.fill();
    ctx.fillStyle = "#facc15"; ctx.fillRect(-13, -61, 26, 4);
    ctx.strokeStyle = "#e7e5e4"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(16, -10); ctx.quadraticCurveTo(34, -34, 30, -56); ctx.stroke();
    ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(0, -28, 6, 0, Math.PI * 2); ctx.fill();
  } else if (unit.cls === "citizen") {
    ctx.strokeStyle = "#f2c79b"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-13, -30); ctx.lineTo(-24, -52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13, -30); ctx.lineTo(24, -52); ctx.stroke();
    ctx.fillStyle = "#0ea5e9"; ctx.font = "900 16px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("HELP!", 0, -70);
  }
  ctx.restore();
};

TB.drawUnit = function drawUnit(ctx, state, unit) {
  var L = TB.LAYOUT;
  var cx = L.boardX + unit.px * L.tileW + L.tileW / 2;
  var cy = L.boardY + unit.py * L.tileH + L.tileH - 14;
  var cls = TB.CLASSES[unit.cls];
  var selected = state.selectedId === unit.id;
  var acting = state.actingId === unit.id;
  if (selected || acting) {
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(cx, cy + 2, 34, 12, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#facc15";
    var ay = cy - 96 + Math.sin(state.time * 5) * 3;
    ctx.beginPath(); ctx.moveTo(cx - 11, ay); ctx.lineTo(cx + 11, ay); ctx.lineTo(cx, ay + 14); ctx.closePath(); ctx.fill();
  }
  ctx.save();
  if (unit.acted && unit.side === "hero") ctx.globalAlpha = 0.55;
  TB.drawUnitSprite(ctx, state, unit, cx, cy, 1);
  ctx.restore();
  if (unit.flash > 0) {
    ctx.fillStyle = "rgba(255,255,255," + (unit.flash * 0.55) + ")";
    ctx.beginPath(); ctx.arc(cx, cy - 36, 30, 0, Math.PI * 2); ctx.fill();
  }
  /* HP bar + numbers */
  var bw = 58, bx = cx - bw / 2, by = cy - 86;
  ctx.fillStyle = "rgba(2,12,20,0.85)"; TB.roundRect(ctx, bx - 2, by - 2, bw + 4, 13, 4); ctx.fill();
  ctx.fillStyle = "#450a0a"; ctx.fillRect(bx, by, bw, 9);
  var frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? "#22c55e" : frac > 0.25 ? "#f59e0b" : "#ef4444";
  ctx.fillRect(bx, by, bw * frac, 9);
  ctx.fillStyle = "#fff"; ctx.font = "900 11px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(unit.hp + "/" + unit.maxHp, cx, by + 9);
  /* class badge */
  ctx.fillStyle = cls.dark; ctx.beginPath(); ctx.arc(cx - 30, by + 4, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "900 12px system-ui, sans-serif";
  ctx.fillText(cls.icon, cx - 30, by + 8);
  /* wet tag */
  if (unit.wet) {
    ctx.fillStyle = "#0284c7"; TB.roundRect(ctx, cx + 16, by - 3, 36, 16, 5); ctx.fill();
    ctx.fillStyle = "#e0f2fe"; ctx.font = "900 11px system-ui, sans-serif";
    ctx.fillText("WET", cx + 34, by + 9);
  }
  /* name plate */
  ctx.font = "900 13px system-ui, sans-serif";
  var nw = ctx.measureText(unit.name).width + 16;
  ctx.fillStyle = unit.side === "hero" ? "rgba(8,74,110,0.92)" : unit.side === "enemy" ? "rgba(127,29,29,0.92)" : "rgba(113,63,18,0.92)";
  TB.roundRect(ctx, cx - nw / 2, cy + 6, nw, 18, 6); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.fillText(unit.name, cx, cy + 19);
  if (unit.acted && unit.side === "hero") {
    ctx.fillStyle = "#4ade80"; ctx.font = "900 15px system-ui, sans-serif";
    ctx.fillText("✓", cx + nw / 2 + 9, cy + 20);
  }
  /* enemy intent badge: who they hunt, skull if lethal */
  if (unit.side === "enemy" && state.phase === "player") {
    var intent = TB.enemyIntent(state, unit);
    if (intent && intent.inReach) {
      ctx.fillStyle = intent.lethal ? "#dc2626" : "#7f1d1d";
      ctx.beginPath(); ctx.arc(cx + 34, cy - 34, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "900 12px system-ui, sans-serif";
      ctx.fillText(intent.lethal ? "☠" : intent.target.name[0], cx + 34, cy - 30);
    }
  }
};

TB.drawTurnOrderStrip = function drawTurnOrderStrip(ctx, state) {
  var L = TB.LAYOUT;
  ctx.fillStyle = "#0b2233"; ctx.fillRect(0, L.stripY, L.W, L.stripH);
  ctx.fillStyle = "#7dd3fc"; ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("TURN", 14, L.stripY + 24);
  ctx.fillText("ORDER ▶", 14, L.stripY + 44);
  var order = TB.turnOrder(state);
  var x0 = 96, avail = L.W - x0 - 12, chipW = Math.min(104, avail / Math.max(1, order.length) - 5);
  var activeId = state.actingId || state.selectedId;
  order.forEach(function (u, i) {
    var x = x0 + i * (chipW + 5), y = L.stripY + 6, h = L.stripH - 12;
    var isActive = u.id === activeId;
    ctx.save();
    if (u.acted) ctx.globalAlpha = 0.42;
    ctx.fillStyle = u.side === "hero" ? "#0c3a52" : "#4a1420";
    TB.roundRect(ctx, x, y, chipW, h, 8); ctx.fill();
    ctx.strokeStyle = isActive ? "#facc15" : TB.CLASSES[u.cls].color;
    ctx.lineWidth = isActive ? 4 : 2; ctx.stroke();
    ctx.fillStyle = TB.CLASSES[u.cls].color;
    ctx.beginPath(); ctx.arc(x + 17, y + h / 2 - 4, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "900 14px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(TB.CLASSES[u.cls].icon, x + 17, y + h / 2 + 1);
    ctx.textAlign = "left"; ctx.font = "900 13px system-ui, sans-serif";
    ctx.fillText(u.name, x + 34, y + 19);
    ctx.fillStyle = "#450a0a"; ctx.fillRect(x + 34, y + 25, chipW - 42, 7);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(x + 34, y + 25, (chipW - 42) * Math.max(0, u.hp / u.maxHp), 7);
    ctx.fillStyle = "#bae6fd"; ctx.font = "700 11px system-ui, sans-serif";
    ctx.fillText(u.hp + " HP" + (u.wet ? " 💧" : ""), x + 34, y + 43);
    if (isActive) { ctx.fillStyle = "#facc15"; ctx.font = "900 15px system-ui, sans-serif"; ctx.fillText("▶", x + chipW - 18, y + 19); }
    if (u.acted) { ctx.fillStyle = "#4ade80"; ctx.font = "900 15px system-ui, sans-serif"; ctx.fillText("✓", x + chipW - 18, y + 19); }
    ctx.restore();
  });
};

TB.drawTopBar = function drawTopBar(ctx, state) {
  var L = TB.LAYOUT;
  ctx.fillStyle = "#081a29"; ctx.fillRect(0, 0, L.W, L.stripY);
  ctx.fillStyle = "#e0f2fe"; ctx.font = "900 25px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("🌊 TIDEBOUND COMMAND", 16, 30);
  ctx.fillStyle = "#7dd3fc"; ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText(state.map.title + "  ·  " + state.difficulty, 16, 52);
  /* objective pill */
  var obj = "🎯 " + state.map.objective +
    (state.map.objectiveKind === "rescue" ? "  (" + state.rescued + "/" + state.map.rescueGoal + ")" : "") +
    (state.map.objectiveKind === "hold" ? "  (round " + Math.min(state.round, state.map.holdRounds) + "/" + state.map.holdRounds + ")" : "");
  ctx.font = "900 17px system-ui, sans-serif";
  var ow = ctx.measureText(obj).width + 30;
  ctx.fillStyle = "#713f12"; TB.roundRect(ctx, L.W / 2 - ow / 2 + 40, 10, ow, 42, 10); ctx.fill();
  ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#fef9c3"; ctx.textAlign = "center";
  ctx.fillText(obj, L.W / 2 + 40, 37);
  /* round / tide / morale */
  ctx.textAlign = "right";
  ctx.fillStyle = "#e0f2fe"; ctx.font = "900 19px system-ui, sans-serif";
  ctx.fillText("ROUND " + state.round, L.W - 16, 28);
  ctx.fillStyle = state.tideTimer <= 1 ? "#f87171" : "#7dd3fc";
  ctx.font = "900 15px system-ui, sans-serif";
  ctx.fillText("🌊 TIDE Lv " + state.tideLevel + " · rises in " + state.tideTimer + (state.tideTimer === 1 ? " round!" : " rounds"), L.W - 16, 50);
  ctx.fillStyle = "#334155"; ctx.fillRect(L.W - 392, 38, 96, 10);
  ctx.fillStyle = state.morale >= 75 ? "#facc15" : "#38bdf8";
  ctx.fillRect(L.W - 392, 38, 96 * state.morale / 100, 10);
  ctx.fillStyle = "#bae6fd"; ctx.font = "800 11px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("MORALE " + state.morale, L.W - 392, 34);
};

TB.drawForecastCard = function drawForecastCard(ctx, state, x, y, w) {
  var attacker = state.selectedId ? TB.unitById(state, state.selectedId) : null;
  var defender = state.forecastTargetId ? TB.unitById(state, state.forecastTargetId) : null;
  ctx.fillStyle = "#0b2233"; TB.roundRect(ctx, x, y, w, 216, 10); ctx.fill();
  ctx.strokeStyle = defender ? "#dc2626" : "#155e75"; ctx.lineWidth = 2.5; ctx.stroke();
  if (!attacker || !defender || defender.side === attacker.side) {
    ctx.fillStyle = "#7dd3fc"; ctx.font = "900 17px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText("⚡ THE WET COMBO", x + 16, y + 30);
    ctx.fillStyle = "#e2e8f0"; ctx.font = "700 15px system-ui, sans-serif";
    TB.wrapText(ctx, "Push or pull raiders into flood water to soak them (WET). Ivo's lightning then deals +6 and arcs between every Wet foe.", x + 16, y + 58, w - 32, 21, 4);
    ctx.fillStyle = "#fde047"; ctx.font = "800 15px system-ui, sans-serif";
    TB.wrapText(ctx, "Cover −20% hit · High ground +1 range · Tide floods new tiles every " + state.map.tideEvery + " rounds.", x + 16, y + 150, w - 32, 21, 3);
    return;
  }
  var f = TB.forecastAttack(state, attacker, defender);
  ctx.fillStyle = "#fca5a5"; ctx.font = "900 16px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("⚔ COMBAT FORECAST", x + 16, y + 28);
  ctx.fillStyle = "#fff"; ctx.font = "900 19px system-ui, sans-serif";
  ctx.fillText(attacker.name + " → " + defender.name, x + 16, y + 54);
  if (f.kill) {
    ctx.fillStyle = "#dc2626"; TB.roundRect(ctx, x + w - 96, y + 34, 80, 30, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "900 19px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("KILL!", x + w - 56, y + 55); ctx.textAlign = "left";
  }
  ctx.fillStyle = "#fde047"; ctx.font = "900 44px system-ui, sans-serif";
  ctx.fillText(f.hit + "%", x + 16, y + 104);
  ctx.fillStyle = "#bae6fd"; ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText("HIT CHANCE", x + 18, y + 122);
  ctx.fillStyle = "#f87171"; ctx.font = "900 44px system-ui, sans-serif";
  ctx.fillText("−" + f.dmg, x + 150, y + 104);
  ctx.fillStyle = "#bae6fd"; ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText("DAMAGE", x + 152, y + 122);
  /* defender HP after */
  ctx.fillStyle = "#e2e8f0"; ctx.font = "800 14px system-ui, sans-serif";
  ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText(defender.name + " HP " + defender.hp + " → " + f.defHpAfter, x + 232, y + 84);
  ctx.fillStyle = "#450a0a"; ctx.fillRect(x + 232, y + 92, 104, 12);
  ctx.fillStyle = "#22c55e"; ctx.fillRect(x + 232, y + 92, 104 * defender.hp / defender.maxHp, 12);
  ctx.fillStyle = "#facc15"; ctx.fillRect(x + 232, y + 92, 104 * f.defHpAfter / defender.maxHp, 12);
  ctx.fillStyle = "#fca5a5"; ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText(f.counter ? "Counter: " + f.counter.hit + "% · −" + f.counter.dmg + " to " + attacker.name : "No counterattack", x + 16, y + 148);
  ctx.fillStyle = "#a5f3fc"; ctx.font = "700 14px system-ui, sans-serif";
  var ry = y + 172;
  f.reasons.slice(0, 3).forEach(function (r) { ctx.fillText("• " + r, x + 16, ry); ry += 19; });
  if (!f.reasons.length) ctx.fillText("• Clean shot — no terrain modifiers", x + 16, ry);
};

TB.drawSidePanel = function drawSidePanel(ctx, state) {
  var L = TB.LAYOUT, x = L.panelX, w = L.panelW, y = L.boardY;
  var unit = state.selectedId ? TB.unitById(state, state.selectedId) : null;
  ctx.fillStyle = "#0b2233"; TB.roundRect(ctx, x, y, w, 168, 10); ctx.fill();
  ctx.strokeStyle = unit ? TB.CLASSES[unit.cls].color : "#155e75"; ctx.lineWidth = 2.5; ctx.stroke();
  if (unit) {
    var cls = TB.CLASSES[unit.cls];
    TB.drawUnitSprite(ctx, state, unit, x + 52, y + 118, 1.15);
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff"; ctx.font = "900 24px system-ui, sans-serif";
    ctx.fillText(unit.name, x + 104, y + 36);
    ctx.fillStyle = cls.color; ctx.font = "900 16px system-ui, sans-serif";
    ctx.fillText(cls.name.toUpperCase() + (unit.wet ? "  💧 WET" : ""), x + 104, y + 58);
    ctx.fillStyle = "#e2e8f0"; ctx.font = "800 15px system-ui, sans-serif";
    ctx.fillText("HP " + unit.hp + "/" + unit.maxHp + "   ATK " + cls.atk + "   DEF " + cls.def, x + 104, y + 82);
    ctx.fillText("MOVE " + cls.move + "   RANGE " + cls.range[0] + "–" + cls.range[1] + "   SPD " + cls.speed, x + 104, y + 104);
    ctx.fillStyle = "#fde047"; ctx.font = "900 15px system-ui, sans-serif";
    ctx.fillText("★ " + cls.ability + (unit.cd > 0 ? "  (ready in " + unit.cd + ")" : "  READY"), x + 16, y + 132);
    ctx.fillStyle = "#cbd5e1"; ctx.font = "700 13.5px system-ui, sans-serif";
    TB.wrapText(ctx, cls.abilityText, x + 16, y + 150, w - 32, 16, 2);
  } else {
    ctx.fillStyle = "#7dd3fc"; ctx.font = "900 19px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText("SELECT A WARDEN", x + 16, y + 38);
    ctx.fillStyle = "#e2e8f0"; ctx.font = "700 15px system-ui, sans-serif";
    TB.wrapText(ctx, "Blue outlines = move range. Red brackets = attacks with exact forecast. Dashed red arrows = who each raider hunts (☠ = lethal).", x + 16, y + 66, w - 32, 21, 5);
  }
  TB.drawForecastCard(ctx, state, x, y + 178, w);
  /* action buttons */
  var by = y + 404;
  var canAct = unit && unit.side === "hero" && !unit.acted && state.phase === "player" && !state.result;
  TB.drawButton(ctx, state, "ability", x, by, 172, 46,
    unit ? "★ " + TB.CLASSES[unit.cls].ability : "★ Ability",
    { disabled: !canAct || unit.cd > 0, color: state.abilityArmed ? "#a855f7" : "#6d28d9", fontSize: 15 });
  TB.drawButton(ctx, state, "wait", x + 180, by, 80, 46, "Wait ✓", { disabled: !canAct, color: "#155e75" });
  TB.drawButton(ctx, state, "undo", x + 268, by, 84, 46, "↩ Undo", { disabled: !state.undo || !canAct, color: "#155e75" });
  TB.drawButton(ctx, state, "endturn", x, by + 54, w, 50,
    state.phase === "enemy" ? "🌊 RAIDERS MOVING…" : "END TURN ▶  (E)",
    { disabled: state.phase !== "player" || !!state.result, color: "#b45309", fontSize: 19 });
  /* war log */
  ctx.fillStyle = "#7dd3fc"; ctx.font = "900 13px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("TIDE LOG", x + 2, by + 128);
  ctx.fillStyle = "#cbd5e1"; ctx.font = "700 13px system-ui, sans-serif";
  state.log.slice(0, 3).forEach(function (line, i) {
    TB.wrapText(ctx, "• " + line, x + 2, by + 148 + i * 30, w - 4, 15, 2);
  });
};

TB.drawBottomBar = function drawBottomBar(ctx, state) {
  var L = TB.LAYOUT;
  ctx.fillStyle = "#081a29"; ctx.fillRect(0, L.bottomY, L.W, L.H - L.bottomY);
  ctx.fillStyle = "#e0f2fe"; ctx.font = "800 15.5px system-ui, sans-serif"; ctx.textAlign = "left";
  var hint = state.hint || "Click a warden → blue tiles move → red brackets attack. Tab cycles wardens · E ends turn · Esc cancels.";
  TB.wrapText(ctx, "💡 " + hint, 16, L.bottomY + 28, 700, 19, 2);
  var bx = 736, by = L.bottomY + 14, bh = 44;
  TB.drawButton(ctx, state, "prevmap", bx, by, 74, bh, "◀ Map", { color: "#155e75", fontSize: 15 });
  TB.drawButton(ctx, state, "nextmap", bx + 82, by, 74, bh, "Map ▶", { color: "#155e75", fontSize: 15 });
  TB.drawButton(ctx, state, "difficulty", bx + 164, by, 168, bh, "⚔ " + state.difficulty, { color: "#155e75", fontSize: 15 });
  TB.drawButton(ctx, state, "mute", bx + 340, by, 64, bh, state.muted ? "🔇" : "🔊", { color: "#155e75", fontSize: 18 });
  TB.drawButton(ctx, state, "restart", bx + 412, by, 116, bh, "↻ Restart", { color: "#155e75", fontSize: 15 });
};

TB.drawEffects = function drawEffects(ctx, state) {
  state.effects.forEach(function (fx) {
    var from = TB.unitById(state, fx.fromId), to = TB.unitById(state, fx.toId);
    if (!from || !to) return;
    var a = TB.tileCenter(from.x, from.y), b = TB.tileCenter(to.x, to.y);
    a.y -= 40; b.y -= 40;
    var alpha = Math.max(0, 1 - (state.time - fx.born) / fx.life);
    if (fx.kind === "lightning") {
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.strokeStyle = "#fde047"; ctx.lineWidth = 6; ctx.lineJoin = "round";
      ctx.shadowColor = "#facc15"; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      var segs = 7;
      for (var i = 1; i < segs; i++) {
        var t = i / segs;
        ctx.lineTo(a.x + (b.x - a.x) * t + (TB.seededJitter(i, fx.fromId, fx.toId) - 0.5) * 46,
                   a.y + (b.y - a.y) * t + (TB.seededJitter(fx.toId, i, fx.fromId) - 0.5) * 46);
      }
      ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.restore();
    } else {
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.strokeStyle = fx.color || "#fff"; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.restore();
    }
  });
};

TB.drawFloaters = function drawFloaters(ctx, state) {
  state.floaters.forEach(function (f) {
    var age = state.time - f.born;
    var c = TB.tileCenter(f.x, f.y);
    var rise = state.freezeFloaters ? 0 : age * 34;
    ctx.save();
    ctx.globalAlpha = state.freezeFloaters ? 1 : Math.max(0, 1 - age / f.life);
    ctx.font = "900 " + (f.big ? 21 : 16) + "px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 5; ctx.strokeStyle = "rgba(2,12,20,0.9)";
    var yy = c.y - 62 - rise;
    ctx.strokeText(f.text, c.x, yy);
    ctx.fillStyle = f.color; ctx.fillText(f.text, c.x, yy);
    ctx.restore();
  });
};

TB.drawResultOverlay = function drawResultOverlay(ctx, state) {
  if (!state.result) return;
  var L = TB.LAYOUT;
  ctx.fillStyle = "rgba(2,12,20,0.62)"; ctx.fillRect(0, 0, L.W, L.H);
  var w = 560, h = 340, x = L.W / 2 - w / 2, y = 196;
  ctx.fillStyle = "#0b2233"; TB.roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = state.result === "victory" ? "#facc15" : "#ef4444"; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = state.result === "victory" ? "#fde047" : "#f87171";
  ctx.font = "900 54px system-ui, sans-serif";
  ctx.fillText(state.result === "victory" ? "🌊 VICTORY!" : "THE CITY FLOODS…", L.W / 2, y + 78);
  ctx.fillStyle = "#e0f2fe"; ctx.font = "800 19px system-ui, sans-serif";
  ctx.fillText(state.map.title + " — " + state.map.objective, L.W / 2, y + 114);
  if (state.result === "victory") {
    var alive = TB.aliveHeroes(state).length;
    var stars = alive >= 5 ? 3 : alive >= 3 ? 2 : 1;
    ctx.font = "900 44px system-ui, sans-serif"; ctx.fillStyle = "#facc15";
    ctx.fillText("★★★".slice(0, stars) + "☆☆☆".slice(0, 3 - stars), L.W / 2, y + 168);
  }
  ctx.fillStyle = "#cbd5e1"; ctx.font = "800 17px system-ui, sans-serif";
  ctx.fillText("Rounds " + state.round + "  ·  Raiders down " + state.kills +
    "  ·  Damage dealt " + state.damageDealt +
    (state.map.objectiveKind === "rescue" ? "  ·  Rescued " + state.rescued + "/" + state.map.rescueGoal : "") +
    "  ·  Tide Lv " + state.tideLevel, L.W / 2, y + 206);
  ctx.font = "700 15px system-ui, sans-serif"; ctx.fillStyle = "#7dd3fc";
  ctx.fillText(state.result === "victory" ? "The floodgates hold. The city stays dry — this tide." : "Regroup, dry off, and try the combo earlier.", L.W / 2, y + 234);
  if (state.mapIdx < TB.MAPS.length - 1 && state.result === "victory")
    TB.drawButton(ctx, state, "nextmap", L.W / 2 - 196, y + 258, 188, 52, "Next battle ▶", { color: "#b45309", fontSize: 18 });
  TB.drawButton(ctx, state, "restart", L.W / 2 + 8, y + 258, 188, 52, "↻ Play again", { color: "#155e75", fontSize: 18 });
};

TB.drawScene = function drawScene(ctx, state) {
  var L = TB.LAYOUT;
  state.buttons = [];
  var grad = ctx.createLinearGradient(0, 0, 0, L.H);
  grad.addColorStop(0, "#0a2e44"); grad.addColorStop(1, "#061826");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, L.W, L.H);
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  TB.drawTopBar(ctx, state);
  TB.drawTurnOrderStrip(ctx, state);
  TB.drawBoard(ctx, state);
  state.units
    .filter(function (u) { return u.hp > 0 && !u.rescued; })
    .slice().sort(function (a, b) { return a.py - b.py; })
    .forEach(function (u) { TB.drawUnit(ctx, state, u); });
  TB.drawBracketLabels(ctx, state);
  TB.drawEffects(ctx, state);
  TB.drawFloaters(ctx, state);
  TB.drawSidePanel(ctx, state);
  TB.drawBottomBar(ctx, state);
  ctx.restore();
  TB.drawResultOverlay(ctx, state);
};
