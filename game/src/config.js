// Starfall Prospector — tuning constants. One place for every number that
// shapes a run: the map, the ship, fuel, the clock and what a find is worth.
export const WORLD = {
  width: 4200,
  height: 3000,
  starLayers: [140, 90, 50],
};

export const SHIP = {
  radius: 13,
  accel: 300,
  maxSpeed: 330,
  // A trace of drag so a ship left alone settles instead of drifting forever.
  drag: 0.05,
  fuelMax: 100,
  thrustBurn: 3.6,
  scanRange: 760,
  mineRange: 62,
  holdMax: 50,
};

export const RUN = {
  // A five-minute expedition, as the briefing promises.
  clockSeconds: 300,
  oreCredit: 4,
  bankBonus: 10,
};

export const STATION = {
  x: WORLD.width / 2,
  y: WORLD.height / 2,
  radius: 46,
  dockRange: 120,
};

// Planet and site kinds. Richness grows with distance from home: the outer
// systems pay for the fuel it costs to reach them.
export const SITE_KINDS = [
  { key: 'ice', name: 'Ice World', color: '#a8d8ea', deep: '#5b8fb0', ore: [8, 14], scan: [15, 30] },
  { key: 'desert', name: 'Desert World', color: '#e0b070', deep: '#9c6b34', ore: [8, 14], scan: [15, 30] },
  { key: 'ocean', name: 'Ocean World', color: '#4fa8e0', deep: '#1d5f9e', ore: [10, 16], scan: [20, 35] },
  { key: 'volcanic', name: 'Volcanic World', color: '#e05a2a', deep: '#7a1e08', ore: [12, 18], scan: [25, 40] },
  { key: 'gas', name: 'Gas Giant', color: '#d8b58a', deep: '#8a6a4a', ore: [14, 20], scan: [20, 35] },
  { key: 'ringed', name: 'Ringed Planet', color: '#c8b8e8', deep: '#6a5a9a', ore: [14, 20], scan: [25, 40] },
  { key: 'asteroid', name: 'Asteroid Field', color: '#b8b0a8', deep: '#6e665e', ore: [16, 24], scan: [20, 35] },
  { key: 'derelict', name: 'Derelict Station', color: '#9aa4ae', deep: '#4a545e', ore: [18, 26], scan: [35, 60] },
];

// Rare finds, one each per map, hidden on a site until it is scanned. Each
// one changes the next move: fuel in the field, or a windfall of credits.
export const RARE_FINDS = [
  { key: 'beacon', name: 'Ancient Beacon', bonus: '+30 fuel', color: '#ffd94a' },
  { key: 'relic', name: 'Alien Relic', bonus: '+150 credits', color: '#ff7ad9' },
  { key: 'water', name: 'Water Ice Cache', bonus: '+20 fuel', color: '#7ad9ff' },
];

export const STEP = 1 / 60;
