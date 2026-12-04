export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const WORLD = { width: 4200, height: 2800 };

export const SHIP = {
  radius: 14,
  accel: 560,
  maxSpeed: 340,
  boostMaxSpeed: 560,
  boostAccel: 920,
  friction: 0.986,
  brakeFriction: 0.94,
  boostDrain: 24,
  fuelRecover: 14,
  fuelMax: 100,
  scanRadius: 200,
};

export const PALETTE = {
  bgTop: '#060914',
  bgMid: '#0a1430',
  bgBottom: '#04060d',
  text: '#edf5ff',
  muted: '#9ab0cf',
  accent: '#7dd3ff',
  gold: '#ffd36a',
  good: '#8df0b0',
  warn: '#ffb38a',
  panel: 'rgba(10, 18, 34, 0.78)',
  panelEdge: 'rgba(130, 180, 255, 0.26)',
  minimapBg: 'rgba(7, 12, 24, 0.84)',
  ship: '#e8f7ff',
  shipGlow: '#6fd3ff',
  thrust: '#ffbf7a',
  shard: '#9dffea',
};

export const PLANET_DEFS = [
  { name: 'Aurelia', type: 'Azure Ocean', colors: ['#8fe8ff', '#2f7fc6', '#0f3f73'], ring: '#b7f0ff', note: 'Liquid oceans shimmer beneath silver mist.' },
  { name: 'Cinder', type: 'Ember Forge', colors: ['#ffbe8a', '#df6a3d', '#6f2418'], ring: '#ffd1a6', note: 'Volcanic veins pulse with ancient heat.' },
  { name: 'Verdantis', type: 'Jade Garden', colors: ['#aaf3bf', '#43ad6f', '#164f34'], ring: '#d0ffd9', note: 'A lush world wrapped in emerald clouds.' },
  { name: 'Nyx', type: 'Violet Shard', colors: ['#ddb8ff', '#7f56de', '#2f1b63'], ring: '#f0d6ff', note: 'Crystalline plains sing in stellar wind.' },
  { name: 'Saffron', type: 'Golden Dune', colors: ['#ffe6a8', '#dfa84d', '#704c18'], ring: '#fff0c4', note: 'Endless dunes hide buried observatories.' },
  { name: 'Glacia', type: 'Frost Halo', colors: ['#e2f7ff', '#86bddf', '#2d5673'], ring: '#f3fbff', note: 'Ice rings glitter like scattered glass.' },
  { name: 'Rosette', type: 'Rose Nebula', colors: ['#ffc0d8', '#de6f9f', '#5f2242'], ring: '#ffd9ea', note: 'Rose storms drift over silent seas.' },
  { name: 'Orionis', type: 'Verdant Giant', colors: ['#c7f58c', '#72b043', '#2d4f16'], ring: '#e6ffbe', note: 'A giant world with gentle gravity wells.' },
  { name: 'Mirelle', type: 'Teal Mirage', colors: ['#9af2e4', '#2f9f98', '#124d4a'], ring: '#c8fff7', note: 'Shifting teal clouds hide warm mineral seas.' },
  { name: 'Kestrel', type: 'Amber Drift', colors: ['#ffd59a', '#e08a3a', '#6a3a12'], ring: '#ffe4b8', note: 'Amber dust rings drift in slow golden tides.' },
  { name: 'Umbra', type: 'Indigo Hollow', colors: ['#b8c8ff', '#5a66b8', '#23285a'], ring: '#d6deff', note: 'A quiet indigo giant with hidden outposts.' },
  { name: 'Pyris', type: 'Copper Storm', colors: ['#ffc7a1', '#d06a4a', '#5a261e'], ring: '#ffd8c8', note: 'Copper storms flash across rugged plains.' },
];

export const SITE_NAMES = [
  'Derelict Relay', 'Sunken Probe', 'Monolith Field', 'Drift Beacon', 'Glass Ruins', 'Echo Array',
  'Wreck Lattice', 'Signal Spire', 'Archive Pod', 'Nomad Cache', 'Prism Vault', 'Comet Buoy'
];

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
