// Neon Rain — car state and top-down driving physics.
// A car is a point with heading, speed and lateral drift; the road is a
// centreline, so off-track and puddles change grip and top speed.
window.NR = window.NR || {};

NR.newCar = function newCar(def, track, gridSlot) {
  // Grid slots sit just behind the start line, staggered two abreast.
  const back = 46 + Math.floor(gridSlot / 2) * 52;
  const side = (gridSlot % 2 === 0 ? -1 : 1) * 34;
  const start = NR.sampleAt(track, 0);
  const behind = NR.sampleAt(track, -Math.round(back / (track.length / track.count)));
  const nx = Math.cos(behind.angle + Math.PI / 2), ny = Math.sin(behind.angle + Math.PI / 2);
  return {
    def, x: behind.x + nx * side, y: behind.y + ny * side,
    angle: behind.angle, speed: 0, steer: 0,
    s: track.length - back, lap: 1, progress: 0,
    lapStart: 0, lapTimes: [], bestLap: null, totalTime: null,
    finished: false, finishTime: null,
    nitro: 60, boosting: false, drifting: false,
    offTrack: false, onPuddle: false,
    skid: 0, // lateral slip amount, drives drift trails + nitro gain
    trail: [], // recent skid-mark points
    flash: 0, // finish-line flash timer
    ai: { targetSpeed: 0, brake: false },
  };
};

// Keep an angle in (-PI, PI].
NR.wrapAngle = function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
};

// One physics step for any car. `drive` = {throttle 0..1, brake, steer -1..1, nitro}.
NR.stepCar = function stepCar(car, drive, track, dt, now) {
  const cfg = NR.CONFIG;
  const near = NR.nearestSample(track, car.x, car.y, car._lastIdx);
  car.offTrack = near.dist > track.half + 6;
  car.onPuddle = false;
  if (!car.offTrack) {
    for (let i = 0; i < track.puddles.length; i++) {
      const p = track.puddles[i];
      if (Math.hypot(car.x - p.x, car.y - p.y) < p.r) { car.onPuddle = true; break; }
    }
  }
  const grip = car.offTrack ? cfg.offTrackGrip : (car.onPuddle ? cfg.puddleGrip : cfg.grip);
  let top = car.offTrack ? cfg.offTrackMax : cfg.maxSpeed;
  car.boosting = false;
  if (drive.nitro && car.nitro > 0 && drive.throttle > 0 && car.speed > 40) {
    car.boosting = true;
    top = cfg.nitroMaxSpeed;
    car.nitro = Math.max(0, car.nitro - cfg.nitroDrain * dt);
  }
  // Steering: sharper at low speed, weaker at high speed, weaker off-road.
  const steerAuthority = 1 / (1 + Math.abs(car.speed) / 260);
  const targetSteer = drive.steer * cfg.steerRate * steerAuthority;
  car.steer += (targetSteer - car.steer) * Math.min(1, 10 * dt);
  car.angle += car.steer * dt * (car.speed >= 0 ? 1 : -1) * (car.offTrack ? 0.8 : 1);
  // Longitudinal forces.
  if (drive.throttle > 0) car.speed += cfg.accel * (car.boosting ? 1.8 : 1) * drive.throttle * dt;
  if (drive.brake) car.speed -= cfg.brake * dt;
  if (drive.throttle <= 0 && !drive.brake) car.speed -= Math.sign(car.speed) * 140 * dt;
  if (car.speed < 0) car.speed = Math.max(car.speed, -cfg.maxReverse);
  // Drag + rolling grip toward top speed.
  car.speed -= car.speed * cfg.drag * dt * 0.4;
  if (car.speed > top) car.speed = Math.max(top, car.speed - 700 * dt);
  if (Math.abs(car.speed) < 4 && drive.throttle <= 0) car.speed = 0;
  // Drift: hard steering at speed builds lateral slip.
  const wantDrift = Math.abs(drive.steer) > 0.75 && Math.abs(car.speed) > 240;
  car.drifting = wantDrift;
  car.skid = wantDrift ? Math.min(1, car.skid + 4 * dt) : Math.max(0, car.skid - 3 * dt);
  if (car.skid > 0.4) {
    car.nitro = Math.min(100, car.nitro + cfg.nitroDriftGain * car.skid * dt);
    const bx = car.x - Math.cos(car.angle) * 14, by = car.y - Math.sin(car.angle) * 14;
    car.trail.push({ x: bx, y: by, life: 1 });
    if (car.trail.length > 90) car.trail.shift();
  }
  for (let i = car.trail.length - 1; i >= 0; i--) {
    car.trail[i].life -= dt * 0.55;
    if (car.trail[i].life <= 0) car.trail.splice(i, 1);
  }
  // Integrate, with a little sideways slide while drifting.
  const slide = car.skid * 0.35;
  const vx = Math.cos(car.angle) * car.speed;
  const vy = Math.sin(car.angle) * car.speed;
  const px = Math.cos(car.angle + Math.PI / 2), py = Math.sin(car.angle + Math.PI / 2);
  car.x += (vx + px * car.speed * slide * 0.25) * dt;
  car.y += (vy + py * car.speed * slide * 0.25) * dt;
  // Soft world bounds.
  car.x = Math.max(60, Math.min(NR.CONFIG.worldW - 60, car.x));
  car.y = Math.max(60, Math.min(NR.CONFIG.worldH - 60, car.y));
  // Lap progress along the centreline (wrapped delta, so reversing or
  // spinning cannot fake a lap).
  const step = track.length / track.count;
  let delta = near.idx - (car._lastIdx === undefined ? near.idx : car._lastIdx);
  if (delta > track.count / 2) delta -= track.count;
  if (delta < -track.count / 2) delta += track.count;
  car._lastIdx = near.idx;
  car.s += delta * step;
  car.progress = car.s;
  // Lap counting: a lap only counts when the start line is crossed after a
  // full loop (s passes a multiple of track length). The first lap starts
  // at the green light, so its time is a full lap time.
  const lapNow = Math.floor(car.s / track.length) + 1;
  if (lapNow > car.lap && !car.finished) {
    const lapTime = now - car.lapStart;
    // Guard: a lap shorter than 8 s cannot be a real full lap.
    if (lapTime > 8 && car.lapStart > 0) {
      car.lapTimes.push(lapTime);
      if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
    }
    car.lap = lapNow;
    car.lapStart = now;
    car.nitro = Math.min(100, car.nitro + NR.CONFIG.nitroLapBonus);
    car.flash = 0.9;
    if (car.lap > NR.CONFIG.laps) {
      car.finished = true;
      car.finishTime = now;
      car.totalTime = now - car.raceStart;
    }
  }
  if (car.flash > 0) car.flash -= dt;
};

// Gentle circle push-apart so cars do not overlap.
NR.separateCars = function separateCars(cars) {
  const r = NR.CONFIG.carRadius * 2 - 4;
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < r) {
        const push = (r - d) / 2;
        const ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const avg = (a.speed + b.speed) / 2;
        a.speed = avg; b.speed = avg;
      }
    }
  }
};

// Race position: finished cars first (by finish time), then by lap + s.
NR.raceOrder = function raceOrder(cars) {
  return cars.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    if (a.lap !== b.lap) return b.lap - a.lap;
    return b.s - a.s;
  });
};
