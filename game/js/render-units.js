/* render-units.js — characters, HUD and the forecast card.
   Every class is a different silhouette in a different saturated colour
   (giant spotted caps vs crystal-shelled beetles) with a name plate and
   HP bar, so the board reads at thumbnail size. The turn-order strip is
   permanent: initiative order, active highlighted, spent dimmed. */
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

/* One character, drawn from shapes. (cx, cy) is the feet centre.
   Glowcaps are giant mushrooms: cream stem body, huge spotted cap in the
   class colour, one unmistakable accessory each. Beetles are low, wide
   crystal-shelled ovals with horns, legs and spikes — the two armies
   never share a silhouette. Grown glowcaps (growth 1-2) draw bigger. */
TB.drawUnitSprite = function drawUnitSprite(ctx, state, unit, cx, cy, scale) {
  var cls = TB.CLASSES[unit.cls];
  var grow = unit.side === "hero" ? 1 + (unit.growth || 0) * 0.17 : 1;
  var s = (scale || 1) * grow * (unit.cls === "boss" ? 1.3 : 1.08);
  var bob = Math.sin(state.time * 3 + unit.id * 1.7) * 1.6;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(s, s);
  /* team ring + shadow */
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(0, 2, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === "hero" ? "#4ade80" : unit.side === "enemy" ? "#ef4444" : "#facc15";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 2, 28, 9, 0, 0, Math.PI * 2); ctx.stroke();

  if (unit.side === "hero" || unit.cls === "citizen") {
    var small = unit.cls === "citizen" ? 0.62 : 1;
    ctx.scale(small, small);
    /* stem body */
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.moveTo(-13, 0); ctx.quadraticCurveTo(-16, -30, -9, -42);
    ctx.lineTo(9, -42); ctx.quadraticCurveTo(16, -30, 13, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(146,64,14,0.55)"; ctx.lineWidth = 2; ctx.stroke();
    /* little arms */
    ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-12, -26); ctx.lineTo(-21, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -26); ctx.lineTo(21, -14); ctx.stroke();
    /* face on the stem */
    ctx.fillStyle = "#1f2937";
    ctx.beginPath(); ctx.arc(-4.5, -32, 2.1, 0, Math.PI * 2); ctx.arc(4.5, -32, 2.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, -27, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = "rgba(244,114,182,0.65)";
    ctx.beginPath(); ctx.arc(-9, -27, 3.2, 0, Math.PI * 2); ctx.arc(9, -27, 3.2, 0, Math.PI * 2); ctx.fill();
    /* THE CAP — huge, class-coloured, spotted; shape varies per class */
    ctx.save();
    ctx.shadowColor = cls.color; ctx.shadowBlur = 12;
    ctx.fillStyle = cls.color;
    ctx.beginPath();
    if (unit.cls === "storm") { /* tall pointed sparkcap */
      ctx.moveTo(-27, -40); ctx.quadraticCurveTo(-12, -78, 3, -92);
      ctx.quadraticCurveTo(16, -72, 27, -40);
      ctx.quadraticCurveTo(0, -31, -27, -40);
    } else if (unit.cls === "keeper") { /* widest mothercap */
      ctx.moveTo(-38, -38); ctx.quadraticCurveTo(-34, -66, 0, -68);
      ctx.quadraticCurveTo(34, -66, 38, -38);
      ctx.quadraticCurveTo(0, -29, -38, -38);
    } else if (unit.cls === "warden") { /* broad shieldcap dome */
      ctx.moveTo(-34, -38); ctx.quadraticCurveTo(-30, -70, 0, -72);
      ctx.quadraticCurveTo(30, -70, 34, -38);
      ctx.quadraticCurveTo(0, -30, -34, -38);
    } else { /* medic / harpoon / citizen dome */
      ctx.moveTo(-30, -38); ctx.quadraticCurveTo(-26, -68, 0, -70);
      ctx.quadraticCurveTo(26, -68, 30, -38);
      ctx.quadraticCurveTo(0, -30, -30, -38);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2.5; ctx.stroke();
    /* cap spots */
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    [[-15, -52, 5], [4, -60, 6], [17, -48, 4], [-4, -45, 3.5]].forEach(function (sp) {
      if (unit.cls === "storm" && sp[1] < -56) sp = [sp[0] * 0.5, sp[1], sp[2] * 0.8];
      ctx.beginPath(); ctx.arc(sp[0], sp[1], sp[2], 0, Math.PI * 2); ctx.fill();
    });
    /* class accessory */
    if (unit.cls === "warden") {
      ctx.fillStyle = "#0f766e"; TB.roundRect(ctx, -27, -34, 30, 36, 9); ctx.fill();
      ctx.strokeStyle = "#ccfbf1"; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = "#5eead4"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-21, -16);
      ctx.quadraticCurveTo(-13, -25, -6, -16); ctx.quadraticCurveTo(0, -8, 2, -16); ctx.stroke();
    } else if (unit.cls === "storm") {
      ctx.fillStyle = "#fde047"; ctx.font = "900 17px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("⚡", -1, -52);
      ctx.strokeStyle = "#78350f"; ctx.lineWidth = 4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(19, -2); ctx.lineTo(26, -52); ctx.stroke();
      ctx.save(); ctx.shadowColor = "#e879f9"; ctx.shadowBlur = 14;
      ctx.fillStyle = "#f0abfc"; ctx.beginPath(); ctx.arc(27, -58, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    } else if (unit.cls === "medic") {
      ctx.fillStyle = "#fff"; ctx.fillRect(-3, -24, 6, 18); ctx.fillRect(-9, -18, 18, 6);
      ctx.fillStyle = "#f59e0b"; TB.roundRect(ctx, 13, -20, 16, 17, 5); ctx.fill();
      ctx.strokeStyle = "#92400e"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#fde68a"; ctx.fillRect(17, -24, 8, 5);
    } else if (unit.cls === "harpoon") {
      ctx.strokeStyle = "#65a30d"; ctx.lineWidth = 4.5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-20, -6); ctx.quadraticCurveTo(6, -34, 27, -64); ctx.stroke();
      ctx.fillStyle = "#e7e5e4";
      ctx.beginPath(); ctx.moveTo(27, -64); ctx.lineTo(16, -62); ctx.lineTo(25, -51); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#a3e635"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(21, -56); ctx.quadraticCurveTo(32, -32, 17, -12); ctx.stroke();
      ctx.fillStyle = "#84cc16";
      ctx.beginPath(); ctx.ellipse(-2, -40, 7, 4, -0.7, 0, Math.PI * 2); ctx.fill();
    } else if (unit.cls === "keeper") {
      ctx.strokeStyle = "#a16207"; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(28, -48); ctx.stroke();
      ctx.save(); ctx.shadowColor = "#facc15"; ctx.shadowBlur = 13;
      ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(28, -55, 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#fff7ed";
      [[-24, -62], [22, -64], [0, -72]].forEach(function (d) {
        ctx.beginPath(); ctx.arc(d[0], d[1], 3, 0, Math.PI * 2); ctx.fill();
      });
    } else if (unit.cls === "citizen") {
      ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-14, -24); ctx.lineTo(-27, -46); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, -24); ctx.lineTo(27, -46); ctx.stroke();
      ctx.fillStyle = "#fde047"; ctx.font = "900 19px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("HELP!", 0, -82);
    }
    ctx.restore();
    return;
  }

  /* ---- crystal beetles: low wide shell, horns, legs, spikes ---- */
  if (unit.cls === "boss") { /* tattered wing-cape */
    ctx.fillStyle = "rgba(69,10,10,0.9)";
    ctx.beginPath(); ctx.moveTo(-14, -42); ctx.lineTo(-38, 0); ctx.lineTo(-8, -4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, -42); ctx.lineTo(38, 0); ctx.lineTo(8, -4); ctx.closePath(); ctx.fill();
  }
  /* legs */
  ctx.strokeStyle = "#292524"; ctx.lineWidth = 5; ctx.lineCap = "round";
  [-20, -7, 7, 20].forEach(function (lx) {
    ctx.beginPath(); ctx.moveTo(lx * 0.7, -12); ctx.lineTo(lx, 0); ctx.stroke();
  });
  /* shell */
  ctx.save();
  ctx.shadowColor = cls.color; ctx.shadowBlur = 8;
  ctx.fillStyle = cls.color;
  ctx.beginPath(); ctx.ellipse(0, -26, 27, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = cls.dark;
  ctx.beginPath(); ctx.ellipse(0, -18, 27, 13, 0, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(0, -8); ctx.stroke();
  /* crystal spikes on the shell */
  ctx.fillStyle = "#e0f2fe";
  [[-16, -42, 15], [0, -50, 20], [16, -42, 15]].forEach(function (sp) {
    if (unit.cls === "slinger" && sp[0] !== 0) return;
    ctx.beginPath();
    ctx.moveTo(sp[0] - 6, sp[1] + 6); ctx.lineTo(sp[0], sp[1] - sp[2]); ctx.lineTo(sp[0] + 6, sp[1] + 6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(125,211,252,0.9)"; ctx.lineWidth = 1.5; ctx.stroke();
  });
  /* head + angry eyes + mandibles */
  ctx.fillStyle = cls.dark;
  ctx.beginPath(); ctx.arc(0, -34, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#fde047";
  ctx.beginPath(); ctx.arc(-5, -36, 2.6, 0, Math.PI * 2); ctx.arc(5, -36, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-9, -42); ctx.lineTo(-2, -39); ctx.moveTo(9, -42); ctx.lineTo(2, -39); ctx.stroke();
  ctx.strokeStyle = "#e7e5e4"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-9, -25); ctx.quadraticCurveTo(-20, -22, -21, -12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, -25); ctx.quadraticCurveTo(20, -22, 21, -12); ctx.stroke();
  if (unit.cls === "raider") {
    ctx.strokeStyle = "#e7e5e4"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-12, -44); ctx.quadraticCurveTo(-27, -50, -26, -66); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -44); ctx.quadraticCurveTo(27, -50, 26, -66); ctx.stroke();
  } else if (unit.cls === "slinger") {
    ctx.fillStyle = "#f9a8d4"; ctx.beginPath(); ctx.arc(26, -48, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fdf2f8"; ctx.beginPath(); ctx.arc(23, -51, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#9d174d"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(14, -30); ctx.quadraticCurveTo(26, -38, 26, -44); ctx.stroke();
  } else if (unit.cls === "sapper") {
    ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.arc(0, -56, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#92400e"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#451a03"; ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("✸", 0, -51);
    ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -69); ctx.quadraticCurveTo(7, -79, 13, -77); ctx.stroke();
    ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.arc(14, -77, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (unit.cls === "diver") {
    ctx.strokeStyle = "#0369a1"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-6, -46); ctx.quadraticCurveTo(-18, -62, -26, -60); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -46); ctx.quadraticCurveTo(18, -62, 26, -60); ctx.stroke();
    ctx.fillStyle = "#7dd3fc";
    ctx.beginPath(); ctx.arc(-27, -60, 4, 0, Math.PI * 2); ctx.arc(27, -60, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#292524"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-22, -14); ctx.lineTo(-34, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -14); ctx.lineTo(34, -2); ctx.stroke();
  } else if (unit.cls === "boss") {
    /* crystal crown */
    ctx.fillStyle = "#facc15";
    [[-14, 16], [0, 24], [14, 16]].forEach(function (c) {
      ctx.beginPath();
      ctx.moveTo(c[0] - 6, -52); ctx.lineTo(c[0], -52 - c[1]); ctx.lineTo(c[0] + 6, -52);
      ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(0, -20, 6, 0, Math.PI * 2); ctx.fill();
  }
  /* SPORED dusting: pink spore dots all over a dusted beetle */
  if (unit.wet) {
    ctx.fillStyle = "rgba(240,171,252,0.95)";
    [[-18, -38], [-6, -48], [9, -44], [19, -32], [0, -30], [-13, -22], [14, -20]].forEach(function (d) {
      ctx.beginPath(); ctx.arc(d[0], d[1], 3.4, 0, Math.PI * 2); ctx.fill();
    });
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
    var ay = cy - 104 - (unit.growth || 0) * 13 + Math.sin(state.time * 5) * 3;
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
  var bw = 58, bx = cx - bw / 2, by = cy - 94 - (unit.growth || 0) * 13 - (unit.cls === "boss" ? 14 : 0);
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
  /* SPORED tag */
  if (unit.wet) {
    ctx.fillStyle = "#a21caf"; TB.roundRect(ctx, cx + 14, by - 3, 58, 16, 5); ctx.fill();
    ctx.strokeStyle = "#f0abfc"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#fdf4ff"; ctx.font = "900 11px system-ui, sans-serif";
    ctx.fillText("SPORED", cx + 43, by + 9);
  }
  /* GROWN tag */
  if (unit.side === "hero" && unit.growth > 0) {
    ctx.fillStyle = "#3f6212"; TB.roundRect(ctx, cx + 14, by - 3, 66, 16, 5); ctx.fill();
    ctx.strokeStyle = "#a3e635"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#ecfccb"; ctx.font = "900 11px system-ui, sans-serif";
    ctx.fillText("\u{1F331} GROWN\u00d7" + unit.growth, cx + 47, by + 9);
  }
  /* name plate */
  ctx.font = "900 13px system-ui, sans-serif";
  var nw = ctx.measureText(unit.name).width + 16;
  ctx.fillStyle = unit.side === "hero" ? "rgba(20,83,45,0.94)" : unit.side === "enemy" ? "rgba(127,29,29,0.94)" : "rgba(113,63,18,0.94)";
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
  ctx.fillStyle = "#150826"; ctx.fillRect(0, L.stripY, L.W, L.stripH);
  ctx.fillStyle = "#f0abfc"; ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "left";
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
    ctx.fillStyle = u.side === "hero" ? "#123524" : "#4a1420";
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
    ctx.fillText(u.hp + " HP" + (u.wet ? " \u2726" : "") + (u.growth ? " \u{1F331}\u00d7" + u.growth : ""), x + 34, y + 43);
    if (isActive) { ctx.fillStyle = "#facc15"; ctx.font = "900 15px system-ui, sans-serif"; ctx.fillText("▶", x + chipW - 18, y + 19); }
    if (u.acted) { ctx.fillStyle = "#4ade80"; ctx.font = "900 15px system-ui, sans-serif"; ctx.fillText("✓", x + chipW - 18, y + 19); }
    ctx.restore();
  });
};

TB.drawTopBar = function drawTopBar(ctx, state) {
  var L = TB.LAYOUT;
  ctx.fillStyle = "#12071f"; ctx.fillRect(0, 0, L.W, L.stripY);
  ctx.fillStyle = "#fdf4ff"; ctx.font = "900 25px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("\u{1F344} GLOWCAP COMMAND", 16, 30);
  ctx.fillStyle = "#a3e635"; ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText(state.map.title + "  ·  " + state.difficulty, 16, 52);
  /* objective pill */
  var obj = "🎯 " + state.map.objective +
    (state.map.objectiveKind === "rescue" ? "  (" + state.rescued + "/" + state.map.rescueGoal + ")" : "") +
    (state.map.objectiveKind === "hold" ? "  (round " + Math.min(state.round, state.map.holdRounds) + "/" + state.map.holdRounds + ")" : "");
  ctx.font = "900 17px system-ui, sans-serif";
  var ow = ctx.measureText(obj).width + 30;
  ctx.fillStyle = "#713f12"; TB.roundRect(ctx, L.W / 2 - ow / 2 + 6, 10, ow, 42, 10); ctx.fill();
  ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#fef9c3"; ctx.textAlign = "center";
  ctx.fillText(obj, L.W / 2 + 6, 37);
  /* round / tide / morale */
  ctx.textAlign = "right";
  ctx.fillStyle = "#e0f2fe"; ctx.font = "900 19px system-ui, sans-serif";
  ctx.fillText("ROUND " + state.round, L.W - 16, 28);
  ctx.fillStyle = state.tideTimer <= 1 ? "#f87171" : "#f0abfc";
  ctx.font = "900 15px system-ui, sans-serif";
  ctx.fillText("\u{1F344} CREEP Lv " + state.tideLevel + " · spreads in " + state.tideTimer + (state.tideTimer === 1 ? " round!" : " rounds"), L.W - 16, 50);
  ctx.fillStyle = "#334155"; ctx.fillRect(L.W - 440, 38, 96, 10);
  ctx.fillStyle = state.morale >= 75 ? "#facc15" : "#a3e635";
  ctx.fillRect(L.W - 440, 38, 96 * state.morale / 100, 10);
  ctx.fillStyle = "#bae6fd"; ctx.font = "800 11px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("BLOOM " + state.morale, L.W - 440, 34);
};

TB.drawForecastCard = function drawForecastCard(ctx, state, x, y, w) {
  var attacker = state.selectedId ? TB.unitById(state, state.selectedId) : null;
  var defender = state.forecastTargetId ? TB.unitById(state, state.forecastTargetId) : null;
  ctx.fillStyle = "#150826"; TB.roundRect(ctx, x, y, w, 216, 10); ctx.fill();
  ctx.strokeStyle = defender ? "#dc2626" : "#155e75"; ctx.lineWidth = 2.5; ctx.stroke();
  if (!attacker || !defender || defender.side === attacker.side) {
    ctx.fillStyle = "#7dd3fc"; ctx.font = "900 17px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText("\u26a1 THE SPORED COMBO", x + 16, y + 30);
    ctx.fillStyle = "#e2e8f0"; ctx.font = "700 15px system-ui, sans-serif";
    TB.wrapText(ctx, "Push or pull beetles into the mycelium to dust them (SPORED). Lux's bloomshock then deals +6 and arcs between every SPORED foe. SPORED beetles that die BLOOM into new mycelium.", x + 16, y + 58, w - 32, 21, 4);
    ctx.fillStyle = "#fde047"; ctx.font = "800 15px system-ui, sans-serif";
    TB.wrapText(ctx, "Glowcaps in mycelium: root network +2 dmg, and they GROW bigger each round. Cover −20% hit · High stump +1 range · Spore creep spreads every " + state.map.tideEvery + " rounds.", x + 16, y + 150, w - 32, 21, 3);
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
  ctx.font = "800 12px system-ui, sans-serif";
  ctx.fillText(defender.name + " " + defender.hp + " → " + f.defHpAfter, x + 232, y + 84);
  ctx.fillStyle = "#450a0a"; ctx.fillRect(x + 232, y + 92, 104, 12);
  ctx.fillStyle = "#22c55e"; ctx.fillRect(x + 232, y + 92, 104 * defender.hp / defender.maxHp, 12);
  ctx.fillStyle = "#facc15"; ctx.fillRect(x + 232, y + 92, 104 * f.defHpAfter / defender.maxHp, 12);
  ctx.fillStyle = "#fca5a5"; ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText(f.counter ? "Counter: " + f.counter.hit + "% · −" + f.counter.dmg + " to " + attacker.name : "No counterattack", x + 16, y + 144);
  ctx.fillStyle = "#a5f3fc"; ctx.font = "700 14px system-ui, sans-serif";
  var ry = y + 162;
  f.reasons.slice(0, 4).forEach(function (r) { ctx.fillText("• " + r, x + 16, ry); ry += 16; });
  if (!f.reasons.length) ctx.fillText("• Clean shot — no terrain modifiers", x + 16, ry);
};

TB.drawSidePanel = function drawSidePanel(ctx, state) {
  var L = TB.LAYOUT, x = L.panelX, w = L.panelW, y = L.boardY;
  var unit = state.selectedId ? TB.unitById(state, state.selectedId) : null;
  ctx.fillStyle = "#150826"; TB.roundRect(ctx, x, y, w, 168, 10); ctx.fill();
  ctx.strokeStyle = unit ? TB.CLASSES[unit.cls].color : "#155e75"; ctx.lineWidth = 2.5; ctx.stroke();
  if (unit) {
    var cls = TB.CLASSES[unit.cls];
    TB.drawUnitSprite(ctx, state, unit, x + 50, y + 120, 0.92 / (1 + (unit.growth || 0) * 0.17));
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff"; ctx.font = "900 24px system-ui, sans-serif";
    ctx.fillText(unit.name, x + 104, y + 36);
    ctx.fillStyle = cls.color; ctx.font = "900 16px system-ui, sans-serif";
    ctx.fillText(cls.name.toUpperCase() + (unit.wet ? "  \u2726 SPORED" : "") + (unit.growth ? "  \u{1F331} GROWN\u00d7" + unit.growth : ""), x + 104, y + 58);
    ctx.fillStyle = "#e2e8f0"; ctx.font = "800 15px system-ui, sans-serif";
    ctx.fillText("HP " + unit.hp + "/" + unit.maxHp + "   ATK " + cls.atk + "   DEF " + cls.def, x + 104, y + 82);
    ctx.fillText("MOVE " + cls.move + "   RANGE " + cls.range[0] + "–" + cls.range[1] + "   SPD " + cls.speed, x + 104, y + 104);
    ctx.fillStyle = "#fde047"; ctx.font = "900 15px system-ui, sans-serif";
    ctx.fillText("★ " + cls.ability + (unit.cd > 0 ? "  (ready in " + unit.cd + ")" : "  READY"), x + 104, y + 132);
    ctx.fillStyle = "#cbd5e1"; ctx.font = "700 13.5px system-ui, sans-serif";
    TB.wrapText(ctx, cls.abilityText, x + 16, y + 150, w - 32, 16, 2);
  } else {
    ctx.fillStyle = "#7dd3fc"; ctx.font = "900 19px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText("SELECT A GLOWCAP", x + 16, y + 38);
    ctx.fillStyle = "#e2e8f0"; ctx.font = "700 15px system-ui, sans-serif";
    TB.wrapText(ctx, "Cyan outlines = move range. Red brackets = attacks with exact forecast. Dashed red arrows = who each beetle hunts (\u2620 = lethal). Glowing lines = root network.", x + 16, y + 66, w - 32, 21, 5);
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
    state.phase === "enemy" ? "\u{1FAB2} BEETLES MOVING…" : "END TURN ▶  (E)",
    { disabled: state.phase !== "player" || !!state.result, color: "#b45309", fontSize: 19 });
  /* war log */
  ctx.fillStyle = "#7dd3fc"; ctx.font = "900 13px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("GROVE LOG", x + 2, by + 128);
  ctx.fillStyle = "#cbd5e1"; ctx.font = "700 13px system-ui, sans-serif";
  state.log.slice(0, 3).forEach(function (line, i) {
    TB.wrapText(ctx, "• " + line, x + 2, by + 148 + i * 30, w - 4, 15, 2);
  });
};

TB.drawBottomBar = function drawBottomBar(ctx, state) {
  var L = TB.LAYOUT;
  ctx.fillStyle = "#12071f"; ctx.fillRect(0, L.bottomY, L.W, L.H - L.bottomY);
  ctx.fillStyle = "#e0f2fe"; ctx.font = "800 15.5px system-ui, sans-serif"; ctx.textAlign = "left";
  var hint = state.hint || "Click a glowcap → cyan tiles move → red brackets attack. Tab cycles glowcaps · E ends turn · Esc cancels.";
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
  ctx.fillStyle = "#150826"; TB.roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = state.result === "victory" ? "#facc15" : "#ef4444"; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = state.result === "victory" ? "#fde047" : "#f87171";
  ctx.font = "900 54px system-ui, sans-serif";
  ctx.fillText(state.result === "victory" ? "\u{1F344} VICTORY!" : "THE ROT TAKES THE GROVE…", L.W / 2, y + 78);
  ctx.fillStyle = "#e0f2fe"; ctx.font = "800 19px system-ui, sans-serif";
  ctx.fillText(state.map.title, L.W / 2, y + 114);
  if (state.result === "victory") {
    var alive = TB.aliveHeroes(state).length;
    var stars = alive >= 5 ? 3 : alive >= 3 ? 2 : 1;
    ctx.font = "900 44px system-ui, sans-serif"; ctx.fillStyle = "#facc15";
    ctx.fillText("★★★".slice(0, stars) + "☆☆☆".slice(0, 3 - stars), L.W / 2, y + 168);
  }
  ctx.fillStyle = "#cbd5e1"; ctx.font = "800 15px system-ui, sans-serif";
  ctx.fillText("Rounds " + state.round + "  ·  Beetles down " + state.kills + "  ·  Blooms " + state.blooms +
    "  ·  Damage dealt " + state.damageDealt +
    (state.map.objectiveKind === "rescue" ? "  ·  Rescued " + state.rescued + "/" + state.map.rescueGoal : "") +
    "  ·  Spore Lv " + state.tideLevel, L.W / 2, y + 206);
  ctx.font = "700 15px system-ui, sans-serif"; ctx.fillStyle = "#7dd3fc";
  ctx.fillText(state.result === "victory" ? "The grove glows on. The mycelium remembers every bloom." : "Regroup, regrow, and dust them with spores earlier.", L.W / 2, y + 234);
  if (state.mapIdx < TB.MAPS.length - 1 && state.result === "victory")
    TB.drawButton(ctx, state, "nextmap", L.W / 2 - 196, y + 258, 188, 52, "Next battle ▶", { color: "#b45309", fontSize: 18 });
  TB.drawButton(ctx, state, "restart", L.W / 2 + 8, y + 258, 188, 52, "↻ Play again", { color: "#155e75", fontSize: 18 });
};

TB.drawScene = function drawScene(ctx, state) {
  var L = TB.LAYOUT;
  state.buttons = [];
  var grad = ctx.createLinearGradient(0, 0, 0, L.H);
  grad.addColorStop(0, "#1e0a38"); grad.addColorStop(1, "#0a1f14");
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
