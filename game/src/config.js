// config.js — EMBER LANTERN: every tunable number of the night market in one place.
// The keeper defends three paper lanterns from ember moths. One rule: swat the moths
// before they snuff a lantern. Everything else (waves, foes, charms, feats) hangs off it.

export const CFG = {
  W: 960,
  H: 600,
  GROUND_Y: 540,
  LANTERN_Y: 96,
  LANTERN_XS: [240, 480, 720],
  KEEPER_Y: 512,
  KEEPER_SPEED: 340,
  KEEPER_R: 22,
  SWAT_RADIUS: 92,
  SWAT_ARC: Math.PI * 0.9,
  SWAT_COOLDOWN: 0.28,
  BOLT_INTERVAL: 0.55,
  BOLT_SPEED: 520,
  BOLT_R: 5,
  WAVE_COUNT: 8,
  START_LIVES: 3,
  COMBO_WINDOW: 2.5,
  NEAR_MISS_R: 46,
  COLORS: {
    skyTop: '#1a1033',
    skyBottom: '#3b1d4e',
    stall: '#241536',
    awningA: '#e5484d',
    awningB: '#f5c542',
    lanternGlow: '#ffb347',
    lanternPaper: '#ffd9a0',
    keeper: '#7ee0c3',
    keeperHat: '#f5c542',
    text: '#fff3d6',
    dimText: '#c9b8e8',
    danger: '#ff5d5d',
  },
};

// Six moth-foes. hp = swats/bolts to kill. score = base points. speed in px/s.
export const ENEMY_DEFS = {
  ember:  { hp: 1, score: 50,  speed: 55,  r: 13, color: '#ff9f43', glow: '#ff6b35', label: 'Ember Moth' },
  soot:   { hp: 1, score: 80,  speed: 150, r: 11, color: '#b8b8d0', glow: '#8a8aa8', label: 'Soot Moth' },
  cinder: { hp: 2, score: 120, speed: 42,  r: 15, color: '#e05d44', glow: '#ff8c42', label: 'Cinder Beetle' },
  wisp:   { hp: 1, score: 100, speed: 95,  r: 10, color: '#9be7ff', glow: '#4db8ff', label: 'Wisp' },
  gnat:   { hp: 1, score: 30,  speed: 170, r: 6,  color: '#ffe66d', glow: '#ffd23f', label: 'Gnat' },
  queen:  { hp: 30, score: 1500, speed: 60, r: 44, color: '#ff5d8f', glow: '#c7245a', label: 'Moth Queen' },
};
export const ENEMY_TYPES = ['ember', 'soot', 'cinder', 'wisp', 'gnat', 'queen'];

// Five charms (power-ups). duration 0 = instant effect.
export const POWERUP_DEFS = {
  double: { color: '#ffd23f', label: 'DOUBLE FLAME', desc: 'Bolts fire twice as fast', duration: 10 },
  wide:   { color: '#7ee0c3', label: 'WIDE FAN', desc: 'Swat arc grows half again', duration: 10 },
  oil:    { color: '#ff9f43', label: 'LANTERN OIL', desc: 'Relights one snuffed lantern', duration: 0 },
  slow:   { color: '#9be7ff', label: 'SLOW BURN', desc: 'Every moth drifts at half speed', duration: 6 },
  golden: { color: '#fff3d6', label: 'GOLDEN MOTH', desc: '+500 points and +2 combo', duration: 0 },
};
export const POWERUP_TYPES = ['double', 'wide', 'oil', 'slow', 'golden'];
export const POWERUP_DROP_CHANCE = 0.14;
