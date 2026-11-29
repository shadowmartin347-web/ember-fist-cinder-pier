// Ember Fist — the four fighters. Original characters, drawn procedurally
// by render.js from these silhouettes and palettes. No two share a shape,
// a colour, or a special move.

export const FIGHTERS = {
  KARA: {
    id: 'KARA',
    name: 'Kara',
    title: 'Ember Brawler',
    desc: 'Close-range fire fists. Fastest punches on the pier.',
    palette: { skin: '#f2a65e', main: '#e8491d', dark: '#7a1e08', accent: '#ffb347', glow: '#ff6a00' },
    hp: 100,
    speed: 4.6,
    // Silhouette: stocky, wide shoulders, ember gauntlets, short mohawk flame.
    build: { height: 132, width: 64, shoulders: 62, headR: 17, mohawk: true, gauntlets: true },
    stats: { power: 3, speed: 4, range: 2, health: 3 },
    special: { id: 'ember-rush', name: 'Ember Rush', desc: 'Dash punch trailing fire', range: 150, damage: 16, meterCost: 50 },
  },
  TIDE: {
    id: 'TIDE',
    name: 'Tide',
    title: 'Wave Duelist',
    desc: 'Mid-range tide blade. Controls space with long slashes.',
    palette: { skin: '#cfe8ef', main: '#1d7fa8', dark: '#0b3d55', accent: '#7fe3ff', glow: '#2fb8e8' },
    hp: 100,
    speed: 4.0,
    // Silhouette: tall and lean, long coat, curved wave blade, swept hair.
    build: { height: 152, width: 50, shoulders: 48, headR: 15, blade: true, coat: true },
    stats: { power: 3, speed: 3, range: 5, health: 3 },
    special: { id: 'wave-slash', name: 'Wave Slash', desc: 'Crescent wave arc at range', range: 260, damage: 14, meterCost: 50 },
  },
  BRAMBLE: {
    id: 'BRAMBLE',
    name: 'Bramble',
    title: 'Thorn Grappler',
    desc: 'Slow, huge damage. Command grab ignores block.',
    palette: { skin: '#8a6b4a', main: '#3f7a2e', dark: '#1d3d14', accent: '#a8e063', glow: '#7dc242' },
    hp: 115,
    speed: 3.2,
    // Silhouette: massive, hunched, thorn vines on the arms, bark pauldrons.
    build: { height: 158, width: 84, shoulders: 84, headR: 18, thorns: true, pauldrons: true },
    stats: { power: 5, speed: 2, range: 2, health: 5 },
    special: { id: 'thorn-grab', name: 'Thorn Grab', desc: 'Unblockable vine slam', range: 110, damage: 24, meterCost: 50 },
  },
  VOLT: {
    id: 'VOLT',
    name: 'Volt',
    title: 'Storm Striker',
    desc: 'Fastest kicks on the pier. Fragile — do not get hit.',
    palette: { skin: '#e8d9f2', main: '#7a2ee8', dark: '#3d1478', accent: '#ffe14d', glow: '#b06bff' },
    hp: 85,
    speed: 5.4,
    // Silhouette: slim, long legs, lightning hair spike, scarf trailing.
    build: { height: 148, width: 46, shoulders: 44, headR: 14, spike: true, scarf: true },
    stats: { power: 3, speed: 5, range: 3, health: 2 },
    special: { id: 'storm-kick', name: 'Storm Kick', desc: 'Triple lightning kick', range: 130, damage: 18, meterCost: 50 },
  },
};

export const FIGHTER_ORDER = ['KARA', 'TIDE', 'BRAMBLE', 'VOLT'];

export function fighterById(id) {
  return FIGHTERS[id] || FIGHTERS.KARA;
}
