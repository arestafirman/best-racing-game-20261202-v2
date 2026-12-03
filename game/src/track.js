// Neon Rain — the three night circuits.
// Each track is a closed Catmull-Rom spline through hand-placed control
// points, sampled into a dense centreline. Cars race along the centreline;
// the nearest sample gives position, lap progress and off-track checks.
window.NR = window.NR || {};

// Control points (world coords, 3600 x 2400). Shapes are original.
NR.TRACK_POINTS = {
  // Figure-eight: two lobes crossing at the centre, hairpin at the right
  // tip, S-curves on the top straight, a tight chicane lower-left.
  meridian: [
    [1800, 1200], [2250, 780], [2620, 640], [2960, 820], [3080, 1120],
    [2960, 1480], [2580, 1700], [2160, 1620], [1800, 1200],
    [1420, 1560], [1080, 1740], [720, 1620], [520, 1300], [560, 980],
    [820, 760], [1180, 700], [1500, 860],
  ],
  // Dockside street circuit: long straights joined by tight 90-degree
  // corners, a chicane through the container yard, one underpass.
  harbor: [
    [560, 560], [1500, 520], [2400, 520], [3060, 560], [3120, 900],
    [2820, 940], [2780, 1250], [3100, 1300], [3120, 1680], [2800, 1880],
    [1800, 1900], [800, 1880], [520, 1660], [520, 1320], [860, 1280],
    [880, 960], [540, 920],
  ],
  // Downtown loop: fast esses on the north straight, then the road winds
  // 270 degrees around the plaza spiral before rejoining the straight.
  spiral: [
    [700, 1180], [1000, 640], [1600, 520], [2300, 560], [2920, 820],
    [3060, 1240], [2780, 1720], [2100, 1900], [1420, 1780], [1180, 1480],
    [1320, 1120], [1680, 900], [2080, 960], [2200, 1240], [1960, 1500],
    [1600, 1460], [1460, 1240],
  ],
};

NR.TRACK_WIDTH = 150;
NR.TRACK_HALF = NR.TRACK_WIDTH / 2;

// One Catmull-Rom segment between p1 and p2, guided by p0 and p3.
NR.catmullPoint = function catmullPoint(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
    (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
    (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
    (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
    (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return [x, y];
};

// Build one track: dense centreline samples with cumulative distance.
NR.buildTrack = function buildTrack(key, meta) {
  const pts = NR.TRACK_POINTS[key];
  const n = pts.length;
  const raw = [];
  const perSeg = 26;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i];
    const p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < perSeg; j++) raw.push(NR.catmullPoint(p0, p1, p2, p3, j / perSeg));
  }
  // Cumulative arc length per sample.
  const samples = [];
  let total = 0;
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i], b = raw[(i + 1) % raw.length];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    samples.push({ x: a[0], y: a[1], s: total });
    total += d;
  }
  const count = samples.length;
  for (let i = 0; i < count; i++) {
    const a = samples[i], b = samples[(i + 1) % count];
    samples[i].angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  // Puddles: slippery patches, fixed per track (seeded, deterministic).
  const rng = NR.makeRng(1000 + key.length * 77 + key.charCodeAt(0));
  const puddles = [];
  for (let i = 0; i < 7; i++) {
    const idx = Math.floor(rng() * count);
    puddles.push({ x: samples[idx].x, y: samples[idx].y, r: 42 + rng() * 30, idx });
  }
  // Underpass (harbor only): a bridge crosses the track here.
  const underpass = key === "harbor"
    ? { idx: Math.floor(count * 0.06), len: 26 }
    : null;
  return {
    key, meta, samples, count, length: total,
    width: NR.TRACK_WIDTH, half: NR.TRACK_HALF,
    puddles, underpass,
    startIdx: 0,
  };
};

NR.buildAllTracks = function buildAllTracks() {
  return NR.TRACK_META.map((m) => NR.buildTrack(m.key, m));
};

// Nearest centreline sample to (x, y). With a hint index (the car's last
// sample) the search is windowed around it: at a figure-eight crossing the
// two branches pass close together, and a whole-track search can snap a car
// onto the wrong branch and fake a lap. Without a hint, search all samples.
NR.nearestSample = function nearestSample(track, x, y, hintIdx) {
  const s = track.samples;
  let lo = 0, hi = s.length;
  if (hintIdx !== undefined && hintIdx !== null) {
    const win = 90;
    lo = hintIdx - win; hi = hintIdx + win;
  }
  let best = 0, bestD = Infinity;
  for (let i = lo; i < hi; i++) {
    const idx = ((i % s.length) + s.length) % s.length;
    const dx = s[idx].x - x, dy = s[idx].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = idx; }
  }
  return { idx: best, dist: Math.sqrt(bestD), sample: s[best] };
};

NR.sampleAt = function sampleAt(track, idx) {
  const n = track.count;
  return track.samples[((idx % n) + n) % n];
};

// Point `ahead` px along the centreline from sample index `idx`.
NR.pointAhead = function pointAhead(track, idx, ahead) {
  const step = track.length / track.count;
  const adv = Math.round(ahead / step);
  return NR.sampleAt(track, idx + adv);
};

// How sharply the road turns `ahead` px from `idx` (radians, signed).
NR.turnAhead = function turnAhead(track, idx, ahead) {
  const a0 = NR.sampleAt(track, idx).angle;
  const a1 = NR.pointAhead(track, idx, ahead).angle;
  let d = a1 - a0;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};

// Is sample index `idx` inside the underpass bridge span?
NR.inUnderpass = function inUnderpass(track, idx) {
  if (!track.underpass) return false;
  const u = track.underpass;
  const rel = ((idx - u.idx) % track.count + track.count) % track.count;
  return rel < u.len;
};
