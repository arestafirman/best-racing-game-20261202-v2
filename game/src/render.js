// Neon Rain — canvas rendering: night city, neon track, cars, rain.
window.NR = window.NR || {};

// Pre-build the static city backdrop once per track (dark blocks + windows).
NR.buildCity = function buildCity(track) {
  const rng = NR.makeRng(42 + track.key.length * 13);
  const blocks = [];
  for (let x = 120; x < NR.CONFIG.worldW - 120; x += 260) {
    for (let y = 120; y < NR.CONFIG.worldH - 120; y += 220) {
      if (NR.nearestSample(track, x + 90, y + 80).dist < 260) continue;
      const w = 150 + rng() * 70, h = 110 + rng() * 60;
      const wins = [];
      for (let i = 0; i < 14; i++) {
        wins.push({ dx: 8 + rng() * (w - 20), dy: 8 + rng() * (h - 20),
                    on: rng() < 0.45, hue: rng() < 0.7 ? "#ffd76a" : "#7ad7ff" });
      }
      blocks.push({ x, y, w, h, shade: 10 + rng() * 10, wins });
    }
  }
  return blocks;
};

NR.drawCity = function drawCity(ctx, blocks, cam) {
  ctx.fillStyle = "#07080d";
  ctx.fillRect(cam.x - 40, cam.y - 40, cam.w + 80, cam.h + 80);
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.x > cam.x + cam.w || b.x + b.w < cam.x || b.y > cam.y + cam.h || b.y + b.h < cam.y) continue;
    ctx.fillStyle = "rgb(" + (14 + b.shade) + "," + (16 + b.shade) + "," + (26 + b.shade) + ")";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    for (let j = 0; j < b.wins.length; j++) {
      const w = b.wins[j];
      if (!w.on) continue;
      ctx.fillStyle = w.hue;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(b.x + w.dx, b.y + w.dy, 7, 5);
    }
    ctx.globalAlpha = 1;
  }
};

NR.trackPath = function trackPath(ctx, track) {
  const s = track.samples;
  ctx.beginPath();
  ctx.moveTo(s[0].x, s[0].y);
  for (let i = 1; i < s.length; i++) ctx.lineTo(s[i].x, s[i].y);
  ctx.closePath();
};

NR.drawTrack = function drawTrack(ctx, track) {
  // Asphalt.
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  NR.trackPath(ctx, track);
  ctx.strokeStyle = "#1b1e28";
  ctx.lineWidth = track.width;
  ctx.stroke();
  // Wet sheen: lighter centre band.
  NR.trackPath(ctx, track);
  ctx.strokeStyle = "#232733";
  ctx.lineWidth = track.width - 26;
  ctx.stroke();
  // Neon edges: cyan outside, magenta inside.
  NR.trackPath(ctx, track);
  ctx.strokeStyle = "rgba(0,229,255,0.85)";
  ctx.lineWidth = 4;
  ctx.stroke();
  // Centre dashes.
  ctx.setLineDash([26, 34]);
  NR.trackPath(ctx, track);
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
  // Puddles: dark reflective ellipses on the road.
  for (let i = 0; i < track.puddles.length; i++) {
    const p = track.puddles[i];
    ctx.fillStyle = "rgba(90,140,255,0.20)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.55, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(140,200,255,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.55, 0.4, 0, Math.PI * 2); ctx.stroke();
  }
  // Start / finish line: checkered band across the road.
  const s0 = track.samples[0];
  const nx = Math.cos(s0.angle + Math.PI / 2), ny = Math.sin(s0.angle + Math.PI / 2);
  const sq = 11;
  for (let k = -6; k < 6; k++) {
    for (let r = 0; r < 2; r++) {
      const on = (k + r) % 2 === 0;
      ctx.fillStyle = on ? "#f5f5f5" : "#111111";
      ctx.fillRect(s0.x + nx * k * sq - sq / 2, s0.y + ny * k * sq - sq / 2, sq, sq);
      ctx.save();
      ctx.translate(s0.x, s0.y); ctx.rotate(s0.angle);
      ctx.restore();
    }
  }
  // Underpass bridge (harbor): a road bridge crossing over the track.
  if (track.underpass) {
    const u = track.underpass;
    const c = track.samples[(u.idx + Math.floor(u.len / 2)) % track.count];
    const a = c.angle;
    ctx.save();
    ctx.translate(c.x, c.y); ctx.rotate(a);
    ctx.fillStyle = "#2c3040";
    ctx.fillRect(-40, -track.half - 70, 80, track.width + 140);
    ctx.fillStyle = "#3a3f55";
    ctx.fillRect(-40, -track.half - 70, 80, 14);
    ctx.fillRect(-40, track.half + 56, 80, 14);
    ctx.fillStyle = "rgba(255,210,63,0.9)";
    for (let i = -3; i <= 3; i++) ctx.fillRect(i * 22 - 4, -track.half - 66, 8, 6);
    ctx.restore();
  }
};

// Finish gantry: two posts + checkered beam above the start line.
NR.drawGantry = function drawGantry(ctx, track) {
  const s0 = track.samples[0];
  const nx = Math.cos(s0.angle + Math.PI / 2), ny = Math.sin(s0.angle + Math.PI / 2);
  const h = track.half;
  ctx.strokeStyle = "#c8ccd8";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(s0.x - nx * h, s0.y - ny * h); ctx.lineTo(s0.x - nx * (h + 26), s0.y - ny * (h + 26));
  ctx.moveTo(s0.x + nx * h, s0.y + ny * h); ctx.lineTo(s0.x + nx * (h + 26), s0.y + ny * (h + 26));
  ctx.stroke();
  ctx.save();
  ctx.translate(s0.x, s0.y); ctx.rotate(s0.angle);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? "#111" : "#fff";
    ctx.fillRect(-14, -h + i * (track.width / 12), 28, track.width / 12);
  }
  ctx.fillStyle = "#0b0d13";
  ctx.fillRect(-52, -h - 6, 104, 26);
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("FINISH", 0, -h + 7);
  ctx.restore();
};

// One car silhouette; body type changes the outline, not just the paint.
NR.drawCar = function drawCar(ctx, car, isPlayer) {
  const d = car.def;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Headlight cones.
  const lg = ctx.createLinearGradient(18, 0, 190, 0);
  lg.addColorStop(0, "rgba(255,240,180,0.30)");
  lg.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.moveTo(16, -7); ctx.lineTo(190, -46); ctx.lineTo(190, 46); ctx.lineTo(16, 7);
  ctx.closePath(); ctx.fill();
  // Nitro flame at the exhaust.
  if (car.boosting) {
    const fl = 16 + Math.random() * 22;
    ctx.fillStyle = "rgba(255,170,40,0.95)";
    ctx.beginPath();
    ctx.moveTo(-17, -6); ctx.lineTo(-17 - fl, 0); ctx.lineTo(-17, 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(120,200,255,0.9)";
    ctx.beginPath();
    ctx.moveTo(-17, -3); ctx.lineTo(-17 - fl * 0.55, 0); ctx.lineTo(-17, 3);
    ctx.closePath(); ctx.fill();
  }
  // Shadow.
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath(); ctx.ellipse(2, 3, 21, 12, 0, 0, Math.PI * 2); ctx.fill();
  // Body by type.
  ctx.fillStyle = d.color;
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (d.body === "van") {
    ctx.roundRect(-20, -11, 40, 22, 4);
  } else if (d.body === "roadster") {
    ctx.moveTo(-18, -9); ctx.lineTo(14, -10); ctx.lineTo(20, -5);
    ctx.lineTo(20, 5); ctx.lineTo(14, 10); ctx.lineTo(-18, 9);
    ctx.quadraticCurveTo(-22, 0, -18, -9);
  } else if (d.body === "taxi") {
    ctx.roundRect(-19, -10, 38, 20, 6);
  } else {
    ctx.roundRect(-19, -10, 38, 20, 7);
  }
  ctx.fill(); ctx.stroke();
  // Roof / cabin.
  ctx.fillStyle = "rgba(10,14,24,0.85)";
  ctx.beginPath();
  if (d.body === "van") ctx.roundRect(-12, -8, 22, 16, 3);
  else if (d.body === "roadster") ctx.roundRect(-2, -7, 12, 14, 3);
  else if (d.body === "coupe") ctx.roundRect(-6, -8, 16, 16, 6);
  else ctx.roundRect(-8, -8, 16, 16, 4);
  ctx.fill();
  // Spoiler for hatch + coupe, roof sign for taxi.
  if (d.body === "hatch" || d.body === "coupe") {
    ctx.fillStyle = d.accent;
    ctx.fillRect(-21, -11, 4, 22);
  }
  if (d.body === "taxi") {
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(-4, -13, 12, 5);
    ctx.fillStyle = "#111";
    ctx.font = "bold 5px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("TAXI", 2, -9);
  }
  // Headlights + taillights.
  ctx.fillStyle = "#fff6c8";
  ctx.fillRect(17, -8, 3, 4); ctx.fillRect(17, 4, 3, 4);
  ctx.fillStyle = "#ff2d2d";
  ctx.fillRect(-20, -8, 3, 4); ctx.fillRect(-20, 4, 3, 4);
  // Player marker: small chevron above the car.
  if (isPlayer) {
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.moveTo(0, -26); ctx.lineTo(-7, -36); ctx.lineTo(7, -36);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Name tag above rivals.
  if (!isPlayer) {
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    const w = ctx.measureText(d.name).width + 12;
    ctx.fillRect(car.x - w / 2, car.y - 44, w, 15);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(d.name, car.x, car.y - 36);
  }
};

// Skid-mark trails left by drifting cars.
NR.drawTrails = function drawTrails(ctx, cars) {
  ctx.lineCap = "round";
  for (let i = 0; i < cars.length; i++) {
    const t = cars[i].trail;
    if (t.length < 2) continue;
    ctx.strokeStyle = "rgba(8,8,12,0.55)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(t[0].x, t[0].y);
    for (let j = 1; j < t.length; j++) ctx.lineTo(t[j].x, t[j].y);
    ctx.stroke();
  }
};

// Rain in screen space: diagonal streaks + splash rings on the road.
NR.Rain = {
  drops: [],
  init: function init(seed) {
    const rng = NR.makeRng(seed);
    this.drops = [];
    for (let i = 0; i < NR.CONFIG.rainDrops; i++) {
      this.drops.push({ x: rng() * 1280, y: rng() * 800, v: 520 + rng() * 320, len: 12 + rng() * 14 });
    }
  },
  draw: function draw(ctx, dt) {
    ctx.strokeStyle = "rgba(160,200,255,0.35)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      d.y += d.v * dt; d.x += d.v * dt * 0.18;
      if (d.y > 800) { d.y = -20; d.x = Math.random() * 1280; }
      if (d.x > 1280) d.x = 0;
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.18, d.y - d.len);
    }
    ctx.stroke();
  },
};

// Speed lines while boosting, in screen space around the player.
NR.drawSpeedLines = function drawSpeedLines(ctx, boosting) {
  if (!boosting) return;
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    const r0 = 260 + Math.random() * 120, r1 = r0 + 40 + Math.random() * 60;
    const cx = 640, cy = 400;
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
  }
  ctx.stroke();
};
