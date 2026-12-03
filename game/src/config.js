// Neon Rain — configuration: world size, cars, tracks, tuning.
// All numbers here are original tuning for this game.
window.NR = window.NR || {};
NR.CONFIG = {
  worldW: 3600,
  worldH: 2400,
  viewW: 1280,
  viewH: 800,
  laps: 3,
  carCount: 6,
  // physics (px, seconds)
  accel: 560,
  brake: 900,
  reverseAccel: 300,
  maxSpeed: 430,
  nitroMaxSpeed: 620,
  maxReverse: 160,
  steerRate: 2.9,
  grip: 3.2,
  drag: 0.35,
  offTrackGrip: 1.4,
  offTrackMax: 210,
  puddleGrip: 1.1,
  nitroDrain: 34,
  nitroDriftGain: 26,
  nitroLapBonus: 30,
  carRadius: 17,
  // rain
  rainDrops: 260,
  // camera
  camZoom: 0.92,
};

// Six cars: the player plus five rivals, each a different silhouette.
NR.CARS = [
  { id: "player", name: "Komet-7", color: "#ffd23f", accent: "#ff9f1c", body: "hatch", player: true },
  { id: "vira",   name: "Vira",    color: "#3fa7ff", accent: "#1c6fff", body: "sedan",  player: false },
  { id: "raka",   name: "Raka",    color: "#ff4d5e", accent: "#c81e2b", body: "coupe",  player: false },
  { id: "mira",   name: "Mira",    color: "#b06bff", accent: "#7b2ff7", body: "van",    player: false },
  { id: "dito",   name: "Dito",    color: "#3ddc84", accent: "#0e9f5b", body: "roadster", player: false },
  { id: "sinta",  name: "Sinta",   color: "#ff8a3d", accent: "#e85d04", body: "taxi",   player: false },
];

// Track metadata shown on the select screen and HUD.
NR.TRACK_META = [
  { key: "meridian", name: "Meridian Ring", sub: "Night Loop", lengthKm: "4.2 km",
    desc: "Figure-eight + hairpin, S-curves, chicane" },
  { key: "harbor", name: "Harbor Lights", sub: "Dockside Street", lengthKm: "3.8 km",
    desc: "Tight 90° corners, dock chicane, underpass" },
  { key: "spiral", name: "Neon Spiral", sub: "Downtown Loop", lengthKm: "4.6 km",
    desc: "Fast esses + a 270° spiral loop" },
];
