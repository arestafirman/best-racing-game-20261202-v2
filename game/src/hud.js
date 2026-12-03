// Neon Rain — HUD, minimap, track-select, countdown and results screens.
window.NR = window.NR || {};

NR.fmtTime = function fmtTime(t) {
  if (t === null || t === undefined || !isFinite(t)) return "--:--.-";
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
};

NR.drawHud = function drawHud(ctx, game) {
  const W = NR.CONFIG.viewW, H = NR.CONFIG.viewH;
  const p = game.player;
  const order = NR.raceOrder(game.cars);
  const pos = order.indexOf(p) + 1;
  // Top bar.
  ctx.fillStyle = "rgba(5,7,14,0.72)";
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = "#00e5ff";
  ctx.fillRect(0, 64, W, 2);
  ctx.textBaseline = "middle";
  // Track name + lap.
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(game.track.meta.name.toUpperCase(), 18, 22);
  ctx.fillStyle = "#9fb2d8";
  ctx.font = "14px sans-serif";
  ctx.fillText(game.track.meta.sub + "  •  " + game.track.meta.lengthKm, 18, 46);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("LAP " + Math.min(p.lap, 3) + "/3", 300, 32);
  // Position.
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 34px sans-serif";
  ctx.fillText(pos + "/" + game.cars.length, W / 2, 32);
  ctx.fillStyle = "#9fb2d8";
  ctx.font = "12px sans-serif";
  ctx.fillText("POSITION", W / 2, 54);
  // Speed.
  ctx.textAlign = "right";
  ctx.fillStyle = "#fff";
  ctx.font = "bold 36px sans-serif";
  ctx.fillText(Math.round(Math.abs(p.speed) * 0.55), W - 120, 30);
  ctx.fillStyle = "#9fb2d8";
  ctx.font = "13px sans-serif";
  ctx.fillText("km/h", W - 118, 52);
  ctx.textAlign = "left";
  ctx.fillStyle = "#9fb2d8";
  ctx.font = "13px sans-serif";
  ctx.fillText("BEST  " + NR.fmtTime(p.bestLap), W - 108, 20);
  ctx.fillText("LAP " + (p.lapTimes.length ? NR.fmtTime(p.lapTimes[p.lapTimes.length - 1]) : "--:--.-"), W - 108, 42);
  // Nitro bar, bottom centre.
  const bw = 260, bx = (W - bw) / 2, by = H - 34;
  ctx.fillStyle = "rgba(5,7,14,0.72)";
  ctx.fillRect(bx - 8, by - 8, bw + 16, 30);
  ctx.fillStyle = "#22283a";
  ctx.fillRect(bx, by, bw, 14);
  const ng = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  ng.addColorStop(0, "#00e5ff"); ng.addColorStop(1, "#ff9f1c");
  ctx.fillStyle = ng;
  ctx.fillRect(bx, by, bw * (p.nitro / 100), 14);
  ctx.strokeStyle = p.boosting ? "#ffd23f" : "#5a6a8a";
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, 14);
  ctx.fillStyle = p.boosting ? "#ffd23f" : "#cfe3ff";
  ctx.font = "bold 12px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(p.boosting ? "NITRO!" : "NITRO  [SHIFT / SPACE]", W / 2, by + 7);
  // Finish flash banner.
  if (p.flash > 0) {
    ctx.globalAlpha = Math.min(1, p.flash);
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 44px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(p.lap > 3 ? "FINISH!" : "LAP " + p.lap, W / 2, 150);
    ctx.globalAlpha = 1;
  }
  NR.drawMinimap(ctx, game, W - 226, H - 178);
};

// Minimap: whole track + car dots, bottom-right.
NR.drawMinimap = function drawMinimap(ctx, game, x, y) {
  const w = 200, h = 150;
  const track = game.track;
  const sx = w / NR.CONFIG.worldW, sy = h / NR.CONFIG.worldH;
  ctx.fillStyle = "rgba(5,7,14,0.72)";
  ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
  ctx.strokeStyle = "#5a6a8a";
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 6, y - 6, w + 12, h + 12);
  ctx.strokeStyle = "#00e5ff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  const s = track.samples;
  ctx.moveTo(x + s[0].x * sx, y + s[0].y * sy);
  for (let i = 1; i < s.length; i += 2) ctx.lineTo(x + s[i].x * sx, y + s[i].y * sy);
  ctx.closePath(); ctx.stroke();
  for (let i = 0; i < game.cars.length; i++) {
    const c = game.cars[i];
    ctx.fillStyle = c.def.color;
    ctx.beginPath();
    ctx.arc(x + c.x * sx, y + c.y * sy, c === game.player ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (c === game.player) {
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + c.x * sx, y + c.y * sy, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
};

// Track-select screen: all three circuits side by side.
NR.drawSelect = function drawSelect(ctx, game) {
  const W = NR.CONFIG.viewW, H = NR.CONFIG.viewH;
  ctx.fillStyle = "#07080d";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 52px sans-serif";
  ctx.fillText("NEON RAIN", W / 2, 92);
  ctx.fillStyle = "#00e5ff";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("THREE NIGHT CIRCUITS  •  NITRO  •  3 LAPS  •  6 CARS", W / 2, 132);
  ctx.fillStyle = "#9fb2d8";
  ctx.font = "15px sans-serif";
  ctx.fillText("Pick a circuit — click it, or press 1 / 2 / 3, then ENTER to race", W / 2, 164);
  const cardW = 360, cardH = 420, gap = 30;
  const x0 = (W - (cardW * 3 + gap * 2)) / 2;
  game.selectCards = [];
  for (let i = 0; i < game.tracks.length; i++) {
    const t = game.tracks[i];
    const x = x0 + i * (cardW + gap), y = 200;
    const sel = game.selectedTrack === i;
    const hov = NR.Input.mouse.x >= x && NR.Input.mouse.x <= x + cardW &&
      NR.Input.mouse.y >= y && NR.Input.mouse.y <= y + cardH;
    ctx.fillStyle = sel ? "rgba(0,229,255,0.14)" : "rgba(255,255,255,0.05)";
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeStyle = sel ? "#ffd23f" : (hov ? "#00e5ff" : "#3a4358");
    ctx.lineWidth = sel ? 4 : 2;
    ctx.strokeRect(x, y, cardW, cardH);
    // Mini track map.
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    const s = t.samples;
    const mx = x + 30, my = y + 30, mw = cardW - 60, mh = 210;
    const scx = mw / NR.CONFIG.worldW, scy = mh / NR.CONFIG.worldH;
    ctx.moveTo(mx + s[0].x * scx, my + s[0].y * scy);
    for (let j = 1; j < s.length; j += 2) ctx.lineTo(mx + s[j].x * scx, my + s[j].y * scy);
    ctx.closePath(); ctx.stroke();
    // Start dot.
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.arc(mx + s[0].x * scx, my + s[0].y * scy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(t.meta.name, x + cardW / 2, y + 290);
    ctx.fillStyle = "#00e5ff";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(t.meta.sub + "  •  " + t.meta.lengthKm, x + cardW / 2, y + 318);
    ctx.fillStyle = "#cfe3ff";
    ctx.font = "14px sans-serif";
    ctx.fillText(t.meta.desc, x + cardW / 2, y + 346);
    ctx.fillStyle = sel ? "#ffd23f" : "#9fb2d8";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(sel ? "▶ SELECTED — press ENTER" : "press " + (i + 1), x + cardW / 2, y + 384);
    game.selectCards.push({ x, y, w: cardW, h: cardH, idx: i });
  }
  ctx.fillStyle = "#5a6a8a";
  ctx.font = "13px sans-serif";
  ctx.fillText("WASD / arrows to drive  •  SHIFT or SPACE for nitro  •  R to restart", W / 2, H - 40);
};

// Countdown lights overlay.
NR.drawCountdown = function drawCountdown(ctx, game) {
  const W = NR.CONFIG.viewW;
  ctx.fillStyle = "rgba(5,7,14,0.55)";
  ctx.fillRect(0, 0, W, 200);
  const n = game.countdown;
  for (let i = 0; i < 3; i++) {
    const cx = W / 2 - 70 + i * 70, cy = 110;
    const lit = n <= 3 - i;
    ctx.fillStyle = lit ? "#ff2d2d" : "#333";
    ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#888"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = "#fff";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(n > 0 ? String(n) : "GO!", W / 2, 180);
};

// Results screen: standings, best lap, total time.
NR.drawResults = function drawResults(ctx, game) {
  const W = NR.CONFIG.viewW, H = NR.CONFIG.viewH;
  ctx.fillStyle = "rgba(4,5,10,0.88)";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText("RACE COMPLETE", W / 2, 96);
  ctx.fillStyle = "#00e5ff";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText(game.track.meta.name + "  •  " + game.track.meta.lengthKm + "  •  3 LAPS", W / 2, 130);
  const order = NR.raceOrder(game.cars);
  const x = W / 2 - 300, y0 = 180, rowH = 56;
  ctx.textAlign = "left";
  for (let i = 0; i < order.length; i++) {
    const c = order[i];
    const y = y0 + i * rowH;
    const isP = c === game.player;
    ctx.fillStyle = isP ? "rgba(255,210,63,0.16)" : "rgba(255,255,255,0.05)";
    ctx.fillRect(x, y, 600, 48);
    ctx.fillStyle = i === 0 ? "#ffd23f" : "#cfe3ff";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText((i + 1) + ".", x + 16, y + 31);
    ctx.fillStyle = c.def.color;
    ctx.beginPath(); ctx.arc(x + 74, y + 24, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(c.def.name + (isP ? "  (YOU)" : ""), x + 96, y + 31);
    ctx.textAlign = "right";
    ctx.fillStyle = "#9fb2d8";
    ctx.font = "16px sans-serif";
    const best = c.bestLap !== null ? NR.fmtTime(c.bestLap) : "--:--.-";
    const total = c.totalTime !== null ? NR.fmtTime(c.totalTime) : NR.fmtTime(c.raceTime || 0);
    ctx.fillText("BEST " + best + "   •   " + total, x + 584, y + 31);
    ctx.textAlign = "left";
  }
  const p = game.player;
  const pPos = order.indexOf(p) + 1;
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("You finished " + pPos + " of 6  •  Best lap " + NR.fmtTime(p.bestLap) +
    "  •  Total " + NR.fmtTime(p.totalTime), W / 2, y0 + 6 * rowH + 34);
  ctx.fillStyle = "#9fb2d8";
  ctx.font = "15px sans-serif";
  ctx.fillText("Press R to race again  •  T for track select", W / 2, y0 + 6 * rowH + 66);
};
