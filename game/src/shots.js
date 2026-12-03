// Neon Rain — deterministic screenshot staging.
// ?shot=race|tracks|finish|results&seed=N stages a game state, then sets
// window.__shotReady once it has rendered. The game itself keeps running.
window.NR = window.NR || {};

NR.applyShot = function applyShot(search) {
  const q = new URLSearchParams(search || "");
  const shot = q.get("shot");
  if (!shot) return;
  const seed = parseInt(q.get("seed") || "7", 10) || 7;
  NR.Rain.init(seed);
  const g = NR.Game;
  window.__shotStage = shot;
  const step = g.track.length / g.track.count;

  if (shot === "tracks") {
    g.state = "select";
    g.selectedTrack = 1;
    return;
  }

  if (shot === "results") {
    g.startRace(0, false);
    g.state = "results";
    const totals = [74.2, 76.8, 78.1, 79.6, 81.3, 83.0];
    const bests = [24.1, 24.6, 25.2, 25.8, 26.4, 27.1];
    const order = [1, 0, 2, 3, 4, 5]; // Vira wins, player second.
    for (let i = 0; i < 6; i++) {
      const c = g.cars[order[i]];
      c.finished = true;
      c.lap = 4;
      c.finishTime = g.time + totals[i];
      c.totalTime = totals[i];
      c.bestLap = bests[i];
      c.lapTimes = [bests[i], bests[i] + 0.8, bests[i] + 1.4];
      c.raceTime = totals[i];
    }
    return;
  }

  if (shot === "race" || shot === "finish") {
    const trackIdx = Math.min(2, Math.max(0, parseInt(q.get("track") || "0", 10) || 0));
    g.startRace(trackIdx, false);
    g.state = "race";
    g.raceStart = g.time - 52;
    // Cluster the pack mid-lap (race) or just before the line (finish).
    const baseIdx = shot === "race"
      ? Math.floor(g.track.count * 0.34)
      : g.track.count - 2;
    const lapBase = shot === "race" ? 1 : 2; // completed laps before this one
    const gaps = [0, -38, -70, -105, -140, -180];
    for (let i = 0; i < 6; i++) {
      const c = g.cars[i];
      const idx = baseIdx + Math.round(gaps[i] / step);
      const s = NR.sampleAt(g.track, idx);
      const nx = Math.cos(s.angle + Math.PI / 2), ny = Math.sin(s.angle + Math.PI / 2);
      const side = (i % 2 === 0 ? -1 : 1) * 26;
      c.x = s.x + nx * side; c.y = s.y + ny * side;
      c.angle = s.angle;
      c.speed = shot === "race" ? 340 + (5 - i) * 12 : 410;
      c._lastIdx = ((idx % g.track.count) + g.track.count) % g.track.count;
      c.s = lapBase * g.track.length + s.s;
      c.lap = lapBase + 1;
      c.lapStart = g.time - 24.6;
      c.raceStart = g.raceStart;
      c.bestLap = 24.1 + i * 0.6;
      c.lapTimes = [24.1 + i * 0.6];
      c.nitro = 70;
    }
    // Snap the camera onto the repositioned player at once, so the staged
    // shot is framed on the pack instead of lerping in from the grid.
    g.snapCamera(true);
    if (shot === "race") {
      // Hold the throttle + nitro open for the cover: flames + speed lines.
      const origDrive = NR.Input.drive.bind(NR.Input);
      NR.Input.drive = function stagedDrive() {
        const d = origDrive();
        d.throttle = 1; d.nitro = true; d.steer = 0.15;
        return d;
      };
    }
    return;
  }
};
