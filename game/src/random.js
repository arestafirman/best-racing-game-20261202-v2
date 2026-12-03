// Neon Rain — small seeded random number generator (mulberry32).
// Used for deterministic rain, city lights and staged screenshots.
window.NR = window.NR || {};
NR.makeRng = function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

NR.randRange = function randRange(rng, lo, hi) {
  return lo + rng() * (hi - lo);
};

NR.pick = function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
};
