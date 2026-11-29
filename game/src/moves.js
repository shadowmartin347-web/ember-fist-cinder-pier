// Ember Fist — the 12-move movelist. Every move names its range, damage,
// startup / active / recovery frames and meter gain, so match-ups can be
// learned: long moves are slow, fast moves are short, specials cost meter.

export const MOVES = {
  jab:       { name: 'Jab',        range: 70,  damage: 5,  startup: 4,  active: 3, recovery: 6,  meter: 6,  hitstop: 3, knockback: 2 },
  cross:     { name: 'Cross',      range: 78,  damage: 7,  startup: 6,  active: 3, recovery: 9,  meter: 8,  hitstop: 3, knockback: 3 },
  heavy:     { name: 'Heavy',      range: 92,  damage: 11, startup: 10, active: 4, recovery: 14, meter: 11, hitstop: 6, knockback: 6 },
  uppercut:  { name: 'Uppercut',   range: 80,  damage: 13, startup: 8,  active: 5, recovery: 16, meter: 12, hitstop: 6, knockback: 8, launch: true },
  sweep:     { name: 'Sweep',      range: 105, damage: 9,  startup: 11, active: 4, recovery: 15, meter: 10, hitstop: 5, knockback: 5, low: true },
  special:   { name: 'Special',    range: 0,   damage: 0,  startup: 0,  active: 0, recovery: 0,  meter: 0,  hitstop: 0, knockback: 0, special: true },
  dash:      { name: 'Dash',       range: 0,   damage: 0,  startup: 0,  active: 8, recovery: 6,  meter: 0,  hitstop: 0, knockback: 0, dash: true },
  backdash:  { name: 'Backdash',   range: 0,   damage: 0,  startup: 0,  active: 8, recovery: 6,  meter: 0,  hitstop: 0, knockback: 0, dash: true },
  jump:      { name: 'Jump',       range: 0,   damage: 0,  startup: 0,  active: 0, recovery: 0,  meter: 0,  hitstop: 0, knockback: 0, jump: true },
  airKick:   { name: 'Air Kick',   range: 82,  damage: 8,  startup: 5,  active: 6, recovery: 8,  meter: 8,  hitstop: 4, knockback: 4, air: true },
  block:     { name: 'Block',      range: 0,   damage: 0,  startup: 0,  active: 0, recovery: 0,  meter: 0,  hitstop: 0, knockback: 0, block: true },
  throw:     { name: 'Throw',      range: 64,  damage: 10, startup: 5,  active: 2, recovery: 12, meter: 9,  hitstop: 4, knockback: 7, throw: true },
};

export const MOVE_LIST = Object.keys(MOVES);

// Per-fighter reach multipliers: Tide's blade out-ranges everyone, Kara's
// fists are shortest — the match-up the player has to learn.
export const RANGE_MOD = { KARA: 0.92, TIDE: 1.35, BRAMBLE: 1.0, VOLT: 1.08 };

export function moveFor(fighterId, key) {
  const base = MOVES[key];
  if (!base) return null;
  if (key === 'special') {
    const s = FIGHTERS_SPECIAL[fighterId];
    return { ...base, name: s.name, range: s.range, damage: s.damage, startup: 9, active: 6, recovery: 18, meter: 0, hitstop: 6, knockback: 9, meterCost: s.meterCost };
  }
  return { ...base, range: Math.round(base.range * (RANGE_MOD[fighterId] || 1)) };
}

// Kept local to this module so fighters.js stays the single source of specials.
const FIGHTERS_SPECIAL = {
  KARA: { name: 'Ember Rush', range: 150, damage: 16, meterCost: 50 },
  TIDE: { name: 'Wave Slash', range: 260, damage: 14, meterCost: 50 },
  BRAMBLE: { name: 'Thorn Grab', range: 110, damage: 24, meterCost: 50 },
  VOLT: { name: 'Storm Kick', range: 130, damage: 18, meterCost: 50 },
};
