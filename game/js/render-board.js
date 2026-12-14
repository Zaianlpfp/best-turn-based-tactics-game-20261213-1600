/* render-board.js — drawing the bioluminescent grove board.
   Layout is fixed at 1280x800 so a screenshot and a live tab compose
   identically: title/objective bar, permanent turn-order strip, big
   80x74 tiles, forecast panel on the right, hint bar along the bottom.
   Overlays are thick outlines, never translucent washes — the board
   underneath must stay readable while you plan. */
window.TB = window.TB || {};

TB.LAYOUT = {
  W: 1280, H: 800,
  boardX: 16, boardY: 128, tileW: 80, tileH: 74,
  panelX: 912, panelW: 352,
  stripY: 62, stripH: 58,
  bottomY: 728,
};
TB.tileCenter = function tileCenter(x, y) {
  var L = TB.LAYOUT;
  return { x: L.boardX + x * L.tileW + L.tileW / 2, y: L.boardY + y * L.tileH + L.tileH / 2 };
};
TB.tileRect = function tileRect(x, y) {
  var L = TB.LAYOUT;
  return { x: L.boardX + x * L.tileW, y: L.boardY + y * L.tileH, w: L.tileW, h: L.tileH };
};
TB.seededJitter = function seededJitter(x, y, salt) {
  var n = Math.sin(x * 127.1 + y * 311.7 + (salt || 0) * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

TB.roundRect = function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

TB.drawTerrainTile = function drawTerrainTile(ctx, state, x, y) {
  var r = TB.tileRect(x, y), ch = TB.tileChar(state, x, y);
  var checker = (x + y) % 2 === 0;
  var j1 = TB.seededJitter(x, y, 1), j2 = TB.seededJitter(x, y, 2), j3 = TB.seededJitter(x, y, 3);
  if (ch === "~") {
    /* MYCELIUM: deep violet spore bed, glowing cyan veins + spore dots */
    ctx.fillStyle = checker ? "#3b1478" : "#2e1065";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.save();
    ctx.shadowColor = "#22d3ee"; ctx.shadowBlur = 7;
    ctx.strokeStyle = "rgba(103,232,249,0.9)"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
    for (var i = 0; i < 3; i++) {
      var wy = r.y + 14 + i * 20 + Math.sin(state.time * 2 + x + i * 2) * 2;
      ctx.beginPath();
      ctx.moveTo(r.x + 4, wy);
      ctx.quadraticCurveTo(r.x + 26, wy - 9, r.x + 42, wy);
      ctx.quadraticCurveTo(r.x + 58, wy + 9, r.x + 76, wy - 3);
      ctx.stroke();
    }
    ctx.fillStyle = "#f0abfc";
    for (var d = 0; d < 6; d++) {
      ctx.beginPath();
      ctx.arc(r.x + 8 + TB.seededJitter(x, y, 10 + d) * 64, r.y + 8 + TB.seededJitter(x, y, 20 + d) * 46, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    /* tiny glow mushrooms sprouting from the bed */
    ctx.fillStyle = "#e879f9";
    ctx.beginPath(); ctx.arc(r.x + 14 + j1 * 50, r.y + 18 + j2 * 30, 6, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#fef3c7"; ctx.fillRect(r.x + 12 + j1 * 50, r.y + 18 + j2 * 30, 4, 6);
    ctx.fillStyle = "rgba(240,171,252,0.95)";
    ctx.font = "900 10px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("✦ MYCELIUM", r.x + 40, r.y + 69);
    return;
  }
  if (ch === "#") {
    /* ancient trunk — impassable */
    ctx.fillStyle = checker ? "#0d2b1a" : "#0a2415"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#3f2a14"; ctx.fillRect(r.x + 22, r.y + 16, 36, 58);
    ctx.strokeStyle = "#241708"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(r.x + 32, r.y + 20); ctx.lineTo(r.x + 30, r.y + 70);
    ctx.moveTo(r.x + 48, r.y + 20); ctx.lineTo(r.x + 50, r.y + 70); ctx.stroke();
    ctx.fillStyle = "#14532d";
    [[18, 16, 20], [40, 8, 24], [62, 16, 20], [40, 24, 22]].forEach(function (c) {
      ctx.beginPath(); ctx.arc(r.x + c[0], r.y + c[1], c[2], 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = "#4ade80";
    ctx.beginPath(); ctx.arc(r.x + 30, r.y + 12, 3, 0, Math.PI * 2); ctx.arc(r.x + 52, r.y + 18, 3, 0, Math.PI * 2); ctx.fill();
    return;
  }
  /* moss floor base */
  ctx.fillStyle = ch === "H" ? (checker ? "#2a4a2e" : "#24402a") : (checker ? "#17452f" : "#123a28");
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = "rgba(74,222,128,0.16)"; ctx.lineWidth = 1;
  ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
  /* grass blades + glow specks */
  ctx.strokeStyle = "rgba(110,231,160,0.5)"; ctx.lineWidth = 2; ctx.lineCap = "round";
  for (var g = 0; g < 4; g++) {
    var gx = r.x + 10 + TB.seededJitter(x, y, 30 + g) * 60, gy = r.y + 18 + TB.seededJitter(x, y, 40 + g) * 44;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 2, gy - 8, gx + 5, gy - 11); ctx.stroke();
  }
  if (j1 > 0.45) {
    ctx.fillStyle = j1 > 0.75 ? "#f0abfc" : "#67e8f9";
    ctx.beginPath(); ctx.arc(r.x + 14 + j2 * 52, r.y + 12 + j3 * 48, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  if (ch === "H") {
    /* high stump */
    ctx.fillStyle = "#5b3a1a";
    ctx.beginPath(); ctx.ellipse(r.x + 40, r.y + 40, 30, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#8a5a2b";
    ctx.beginPath(); ctx.ellipse(r.x + 40, r.y + 34, 30, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#5b3a1a"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(r.x + 40, r.y + 34, 19, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r.x + 40, r.y + 34, 9, 5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#bef264"; ctx.font = "900 14px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("▲ HIGH", r.x + 40, r.y + 69);
  } else if (ch === "C") {
    /* crystal cluster — cover */
    var crystals = [[22, 58, 13, 34, "#22d3ee"], [42, 60, 16, 46, "#38bdf8"], [60, 58, 12, 30, "#a78bfa"]];
    crystals.forEach(function (c) {
      ctx.fillStyle = c[4];
      ctx.beginPath();
      ctx.moveTo(r.x + c[0] - c[2] / 2, r.y + c[1]);
      ctx.lineTo(r.x + c[0], r.y + c[1] - c[3]);
      ctx.lineTo(r.x + c[0] + c[2] / 2, r.y + c[1]);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 1.5; ctx.stroke();
    });
    ctx.fillStyle = "#e0f2fe"; ctx.font = "900 11px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("COVER", r.x + 40, r.y + 70);
  } else if (ch === "S") {
    /* fern thicket — cover */
    ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 4; ctx.lineCap = "round";
    for (var f = 0; f < 7; f++) {
      var fx = r.x + 12 + f * 9;
      ctx.beginPath();
      ctx.moveTo(fx, r.y + 62);
      ctx.quadraticCurveTo(fx + (f - 3) * 5, r.y + 34, fx + (f - 3) * 9, r.y + 16 + Math.abs(f - 3) * 5);
      ctx.stroke();
    }
    ctx.strokeStyle = "#86efac"; ctx.lineWidth = 2;
    for (var f2 = 0; f2 < 5; f2++) {
      var fx2 = r.x + 18 + f2 * 11;
      ctx.beginPath(); ctx.moveTo(fx2, r.y + 62);
      ctx.quadraticCurveTo(fx2 + (f2 - 2) * 6, r.y + 40, fx2 + (f2 - 2) * 10, r.y + 26);
      ctx.stroke();
    }
    ctx.fillStyle = "#dcfce7"; ctx.font = "900 11px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("COVER", r.x + 40, r.y + 71);
  } else if (ch === "=") {
    /* root bridge over the spore bed */
    ctx.fillStyle = "#2e1065"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#6b4423"; ctx.fillRect(r.x + 4, r.y + 12, r.w - 8, r.h - 24);
    ctx.strokeStyle = "#3f2a14"; ctx.lineWidth = 2.5;
    for (var p = 0; p < 5; p++) { ctx.beginPath(); ctx.moveTo(r.x + 6 + p * 17, r.y + 12); ctx.lineTo(r.x + 6 + p * 17, r.y + r.h - 12); ctx.stroke(); }
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(r.x + 2, r.y + 10); ctx.quadraticCurveTo(r.x + 40, r.y + 2, r.x + 78, r.y + 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r.x + 2, r.y + 64); ctx.quadraticCurveTo(r.x + 40, r.y + 72, r.x + 78, r.y + 64); ctx.stroke();
  } else if (ch === "G") {
    /* the Mother Tree */
    ctx.fillStyle = "#1c0b33"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#4a2f16"; ctx.fillRect(r.x + 28, r.y + 22, 24, 52);
    ctx.fillStyle = "#166534";
    [[16, 20, 19], [40, 10, 24], [64, 20, 19]].forEach(function (c) {
      ctx.beginPath(); ctx.arc(r.x + c[0], r.y + c[1], c[2], 0, Math.PI * 2); ctx.fill();
    });
    ctx.save();
    ctx.shadowColor = "#facc15"; ctx.shadowBlur = 14;
    ctx.fillStyle = "#fde047";
    ctx.beginPath(); ctx.arc(r.x + 40, r.y + 42, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#fef9c3"; ctx.font = "900 11px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("MOTHER TREE", r.x + 40, r.y + 70);
  }
};

/* ROOT NETWORK: glowing lines link every glowcap standing in mycelium
   to the bed and to each other — the +2 dmg network bonus, drawn. */
TB.drawRootNetwork = function drawRootNetwork(ctx, state) {
  var rooted = TB.aliveHeroes(state).filter(function (h) { return TB.isWater(state, h.x, h.y); });
  if (!rooted.length) return;
  ctx.save();
  ctx.shadowColor = "#22d3ee"; ctx.shadowBlur = 10;
  ctx.strokeStyle = "rgba(103,232,249,0.85)"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
  rooted.forEach(function (h) {
    var c = TB.tileCenter(h.x, h.y);
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      var nx = h.x + d[0], ny = h.y + d[1];
      if (TB.inBoard(nx, ny) && TB.isWater(state, nx, ny)) {
        var n = TB.tileCenter(nx, ny);
        ctx.beginPath(); ctx.moveTo(c.x, c.y + 16); ctx.lineTo(n.x, n.y + 16); ctx.stroke();
      }
    });
  });
  for (var i = 0; i < rooted.length; i++) {
    for (var k = i + 1; k < rooted.length; k++) {
      if (TB.distance(rooted[i], rooted[k]) <= 5) {
        var a = TB.tileCenter(rooted[i].x, rooted[i].y), b = TB.tileCenter(rooted[k].x, rooted[k].y);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y + 16);
        ctx.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + 34, b.x, b.y + 16);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
};

TB.drawMoveOverlay = function drawMoveOverlay(ctx, state) {
  if (!state.moveRange) return;
  state.moveRange.forEach(function (dest) {
    var r = TB.tileRect(dest.x, dest.y);
    ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 4;
    ctx.strokeRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
    ctx.fillStyle = "#22d3ee";
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h - 9, 4, 0, Math.PI * 2); ctx.fill();
  });
  if (state.hoverPath && state.hoverPath.length > 1) {
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 6; ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.beginPath();
    state.hoverPath.forEach(function (t, i) {
      var c = TB.tileCenter(t[0], t[1]);
      if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
    var last = state.hoverPath[state.hoverPath.length - 1];
    var prev = state.hoverPath[state.hoverPath.length - 2];
    var lc = TB.tileCenter(last[0], last[1]), pc = TB.tileCenter(prev[0], prev[1]);
    var ang = Math.atan2(lc.y - pc.y, lc.x - pc.x);
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.moveTo(lc.x + Math.cos(ang) * 16, lc.y + Math.sin(ang) * 16);
    ctx.lineTo(lc.x + Math.cos(ang + 2.5) * 13, lc.y + Math.sin(ang + 2.5) * 13);
    ctx.lineTo(lc.x + Math.cos(ang - 2.5) * 13, lc.y + Math.sin(ang - 2.5) * 13);
    ctx.closePath(); ctx.fill();
  }
};

TB.drawTargetBrackets = function drawTargetBrackets(ctx, state, x, y, color, label) {
  var r = TB.tileRect(x, y), L = 18, inset = 2;
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = "round";
  var corners = [[r.x + inset, r.y + inset, 1, 1], [r.x + r.w - inset, r.y + inset, -1, 1],
                 [r.x + inset, r.y + r.h - inset, 1, -1], [r.x + r.w - inset, r.y + r.h - inset, -1, -1]];
  corners.forEach(function (c) {
    ctx.beginPath();
    ctx.moveTo(c[0] + c[2] * L, c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + c[3] * L);
    ctx.stroke();
  });
  if (label) {
    /* Labels are drawn after the units (see drawBracketLabels) so HP
       bars and heads never cover the forecast numbers. */
    state.pendingLabels.push({ x: x, y: y, color: color, label: label });
  }
};

TB.drawBracketLabels = function drawBracketLabels(ctx, state) {
  (state.pendingLabels || []).forEach(function (p) {
    var r = TB.tileRect(p.x, p.y);
    ctx.font = "900 13px system-ui, sans-serif";
    var w = ctx.measureText(p.label).width + 12;
    ctx.fillStyle = p.color;
    TB.roundRect(ctx, r.x + r.w / 2 - w / 2, r.y - 21, w, 19, 5); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    ctx.fillText(p.label, r.x + r.w / 2, r.y - 7);
  });
  state.pendingLabels = [];
};

TB.drawIntentArrows = function drawIntentArrows(ctx, state) {
  if (state.phase !== "player") return;
  TB.aliveEnemies(state).forEach(function (e) {
    var intent = TB.enemyIntent(state, e);
    if (!intent || !intent.inReach) return;
    var a = TB.tileCenter(e.x, e.y), b = TB.tileCenter(intent.target.x, intent.target.y);
    ctx.strokeStyle = intent.lethal ? "rgba(220,38,38,0.75)" : "rgba(220,38,38,0.32)";
    ctx.lineWidth = intent.lethal ? 3 : 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y - 18); ctx.lineTo(b.x, b.y - 18); ctx.stroke();
    ctx.setLineDash([]);
  });
};

TB.drawBoard = function drawBoard(ctx, state) {
  var L = TB.LAYOUT;
  state.pendingLabels = [];
  ctx.fillStyle = "#1a0b2e";
  TB.roundRect(ctx, L.boardX - 6, L.boardY - 6, TB.COLS * L.tileW + 12, TB.ROWS * L.tileH + 12, 10);
  ctx.fill();
  for (var y = 0; y < TB.ROWS; y++)
    for (var x = 0; x < TB.COLS; x++) TB.drawTerrainTile(ctx, state, x, y);
  TB.drawRootNetwork(ctx, state);
  TB.drawIntentArrows(ctx, state);
  TB.drawMoveOverlay(ctx, state);
  /* attackable / ability targets get brackets + forecast damage label */
  var selected = state.selectedId ? TB.unitById(state, state.selectedId) : null;
  if (selected && state.phase === "player") {
    if (state.abilityArmed) {
      TB.abilityTargets(state, selected).forEach(function (t) {
        TB.drawTargetBrackets(ctx, state, t.x, t.y, "#a855f7", TB.CLASSES[selected.cls].ability.toUpperCase());
      });
    } else if (!selected.acted) {
      TB.attackableTargets(state, selected).forEach(function (t) {
        var f = TB.forecastAttack(state, selected, t);
        TB.drawTargetBrackets(ctx, state, t.x, t.y, "#dc2626",
          f.hit + "% · −" + f.dmg + (f.kill ? " · KILL" : ""));
      });
    }
  }
  if (state.hoverTile) {
    var r = TB.tileRect(state.hoverTile.x, state.hoverTile.y);
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3;
    ctx.strokeRect(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3);
  }
};
