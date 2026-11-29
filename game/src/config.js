// Ember Fist — Clash on Cinder Pier: global tuning constants.
// One place for every number the engine, renderer and shot modes share.

export const GAME = {
  title: 'Ember Fist',
  subtitle: 'Clash on Cinder Pier',
  width: 1280,
  height: 720,
  floorY: 600,          // top of the pier deck
  gravity: 0.9,
  walkSpeed: 4.2,
  dashSpeed: 11,
  jumpVelocity: -16,
  roundTime: 60,        // seconds
  roundsToWin: 2,       // best of 3
  hitstopLight: 3,      // frames of freeze on a light hit
  hitstopHeavy: 6,
  koSlowmoFrames: 90,   // slow-motion frames after a KO
  maxMeter: 100,
};

export const ARENA = {
  leftBound: 70,
  rightBound: 1210,
  // Sun, sea and lighthouse anchors used by the renderer.
  sunX: 1020,
  sunY: 190,
  sunR: 74,
  lighthouseX: 150,
  lighthouseY: 250,
};

// Deterministic RNG (mulberry32) — shot modes and the engine use only this,
// never Math.random, so two captures of the same shot are byte-identical.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
