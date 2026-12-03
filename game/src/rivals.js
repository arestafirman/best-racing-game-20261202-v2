// Neon Rain — rival AI: follow the racing line, brake for corners,
// rubber-band gently to the player so the pack stays close.
window.NR = window.NR || {};

NR.aiDrive = function aiDrive(car, track, player, dt) {
  const cfg = NR.CONFIG;
  const near = NR.nearestSample(track, car.x, car.y, car._lastIdx);
  // Look ahead further the faster we go.
  const look = 90 + Math.abs(car.speed) * 0.55;
  const target = NR.pointAhead(track, near.idx, look);
  // If we are off the road, aim back at the centreline first.
  const aim = car.offTrack ? near.sample : target;
  const want = Math.atan2(aim.y - car.y, aim.x - car.x);
  const diff = NR.wrapAngle(want - car.angle);
  let steer = Math.max(-1, Math.min(1, diff * 2.4));
  // Brake before sharp corners: check the turn 260 px ahead.
  const turn = NR.turnAhead(track, near.idx, 260);
  const cornerSpeed = 300 - Math.min(190, Math.abs(turn) * 420);
  // Rubber-banding: rivals behind the player get a little more pace,
  // rivals ahead get a little less, so the pack never strings out.
  let band = 0;
  if (player && player !== car) {
    const gap = player.s - car.s + (player.lap - car.lap) * track.length;
    band = Math.max(-0.13, Math.min(0.13, gap / 2600));
  }
  const targetSpeed = Math.min(cfg.maxSpeed * (1 + band), cornerSpeed + 60);
  const brake = Math.abs(car.speed) > cornerSpeed && Math.abs(turn) > 0.16;
  const throttle = brake ? 0 : (car.speed < targetSpeed ? 1 : 0.25);
  // Occasional nitro for rivals on straights, for the flame show.
  const nitro = !brake && Math.abs(turn) < 0.05 && car.speed > 300 && car.nitro > 40;
  return { throttle, brake, steer, nitro };
};

// Give every AI a slightly different pace so the pack spreads out.
NR.aiSkill = function aiSkill(car, index) {
  // 0.94 .. 1.0 of base pace, deterministic per rival.
  return 0.94 + (index % 5) * 0.015;
};
