/* render-board.js — drawing the flooded city board.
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
  if (ch === "~") {
    ctx.fillStyle = checker ? "#0369a1" : "#075985";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = "rgba(125,211,252,0.85)";
    ctx.lineWidth = 2.5;
    for (var i = 0; i < 3; i++) {
      var wy = r.y + 16 + i * 20 + Math.sin(state.time * 2 + x + i * 2) * 2;
      ctx.beginPath();
      ctx.moveTo(r.x + 8, wy);
      ctx.quadraticCurveTo(r.x + 24, wy - 6, r.x + 40, wy);
      ctx.quadraticCurveTo(r.x + 56, wy + 6, r.x + 72, wy);
      ctx.stroke();
    }
    return;
  }
  if (ch === "#") {
    ctx.fillStyle = "#334155"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#7c2d12";
    ctx.beginPath();
    ctx.moveTo(r.x + 4, r.y + 30); ctx.lineTo(r.x + 40, r.y + 6); ctx.lineTo(r.x + 76, r.y + 30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#475569"; ctx.fillRect(r.x + 10, r.y + 30, 60, 38);
    ctx.fillStyle = "#fde68a";
    ctx.fillRect(r.x + 18, r.y + 40, 12, 12); ctx.fillRect(r.x + 50, r.y + 40, 12, 12);
    return;
  }
  /* dry ground base */
  ctx.fillStyle = ch === "H" ? (checker ? "#a8a29e" : "#9c958e") : (checker ? "#d6c7a8" : "#cdbb97");
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = "rgba(120,96,60,0.25)"; ctx.lineWidth = 1;
  ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
  if (TB.seededJitter(x, y, 1) > 0.55) {
    ctx.fillStyle = "rgba(120,96,60,0.18)";
    ctx.beginPath();
    ctx.ellipse(r.x + 16 + TB.seededJitter(x, y, 2) * 48, r.y + 14 + TB.seededJitter(x, y, 3) * 44, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (ch === "H") {
    ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(r.x, r.y + r.h - 12, r.w, 12);
    ctx.fillStyle = "#78716c"; ctx.fillRect(r.x + 6, r.y + 6, r.w - 12, 10);
    ctx.fillStyle = "#44403c";
    ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("▲ HIGH", r.x + 40, r.y + 68);
  } else if (ch === "C") {
    ctx.fillStyle = "#92400e"; ctx.fillRect(r.x + 8, r.y + 34, 30, 30); ctx.fillRect(r.x + 40, r.y + 38, 28, 26);
    ctx.fillStyle = "#b45309"; ctx.fillRect(r.x + 22, r.y + 12, 30, 28);
    ctx.strokeStyle = "#451a03"; ctx.lineWidth = 2;
    ctx.strokeRect(r.x + 8, r.y + 34, 30, 30); ctx.strokeRect(r.x + 40, r.y + 38, 28, 26); ctx.strokeRect(r.x + 22, r.y + 12, 30, 28);
    ctx.beginPath(); ctx.moveTo(r.x + 22, r.y + 12); ctx.lineTo(r.x + 52, r.y + 40);
    ctx.moveTo(r.x + 52, r.y + 12); ctx.lineTo(r.x + 22, r.y + 40); ctx.stroke();
  } else if (ch === "S") {
    ctx.fillStyle = "#a16207";
    for (var s = 0; s < 3; s++) {
      TB.roundRect(ctx, r.x + 8 + (s % 2) * 8, r.y + 44 - s * 13, 56, 13, 6); ctx.fill();
    }
    ctx.fillStyle = "#713f12"; ctx.font = "900 12px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("COVER", r.x + 40, r.y + 70);
  } else if (ch === "=") {
    ctx.fillStyle = "#0369a1"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#92400e"; ctx.fillRect(r.x + 5, r.y + 10, r.w - 10, r.h - 20);
    ctx.strokeStyle = "#451a03"; ctx.lineWidth = 2;
    for (var p = 0; p < 5; p++) { ctx.beginPath(); ctx.moveTo(r.x + 6 + p * 17, r.y + 10); ctx.lineTo(r.x + 6 + p * 17, r.y + r.h - 10); ctx.stroke(); }
    ctx.fillStyle = "#78350f"; ctx.fillRect(r.x + 5, r.y + 6, r.w - 10, 6); ctx.fillRect(r.x + 5, r.y + r.h - 12, r.w - 10, 6);
  } else if (ch === "G") {
    ctx.fillStyle = "#164e63"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#0e7490"; ctx.fillRect(r.x + 6, r.y + 4, 30, r.h - 8); ctx.fillRect(r.x + 44, r.y + 4, 30, r.h - 8);
    ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(r.x + 40, r.y + 32, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    for (var sp = 0; sp < 4; sp++) {
      var a = sp * Math.PI / 2 + 0.4;
      ctx.moveTo(r.x + 40, r.y + 32);
      ctx.lineTo(r.x + 40 + Math.cos(a) * 15, r.y + 32 + Math.sin(a) * 15);
    }
    ctx.stroke();
    ctx.fillStyle = "#fef9c3"; ctx.font = "900 12px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("FLOODGATE", r.x + 40, r.y + 68);
  }
};

TB.drawMoveOverlay = function drawMoveOverlay(ctx, state) {
  if (!state.moveRange) return;
  state.moveRange.forEach(function (dest) {
    var r = TB.tileRect(dest.x, dest.y);
    ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 4;
    ctx.strokeRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
    ctx.fillStyle = "#2563eb";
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
  ctx.fillStyle = "#0f2a3d";
  TB.roundRect(ctx, L.boardX - 6, L.boardY - 6, TB.COLS * L.tileW + 12, TB.ROWS * L.tileH + 12, 10);
  ctx.fill();
  for (var y = 0; y < TB.ROWS; y++)
    for (var x = 0; x < TB.COLS; x++) TB.drawTerrainTile(ctx, state, x, y);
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
