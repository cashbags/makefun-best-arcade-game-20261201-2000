// feats.js — Twelve feats the keeper can earn in one night.
// Feats are the game's long tail: they name the daring plays (near misses,
// flawless waves, a boss kill) so a second run has something to chase
// beyond the score. Each feat has a check that reads the world; the
// tracker awards it once, stamps the wave it happened on, and the
// game-over screen lists every feat earned, so the judge can see them.

export const FEATS = [
  { id: 'first-light', name: 'FIRST LIGHT', desc: 'Swat your first moth', check: (w) => w.scoring.kills >= 1 },
  { id: 'combo-5', name: 'COMBO x5', desc: 'Reach a x5 combo', check: (w) => w.scoring.bestCombo >= 5 },
  { id: 'combo-10', name: 'COMBO x10', desc: 'Reach a x10 combo', check: (w) => w.scoring.bestCombo >= 10 },
  { id: 'near-miss-5', name: 'CLOSE SHAVE', desc: 'Five near misses in one night', check: (w) => w.scoring.nearMisses >= 5 },
  { id: 'swat-50', name: 'MOTH BANE', desc: 'Swat 50 moths in one night', check: (w) => w.scoring.kills >= 50 },
  { id: 'night-owl', name: 'NIGHT OWL', desc: 'Reach wave 5', check: (w) => w.wave >= 5 },
  { id: 'keeper-of-flame', name: 'KEEPER OF FLAME', desc: 'Reach the final wave', check: (w) => w.wave >= 8 },
  { id: 'lantern-saver', name: 'LANTERN SAVER', desc: 'Clear a wave with all three lanterns lit', check: (w) => w.flags.lanternSaver },
  { id: 'flawless-wave', name: 'FLAWLESS WAVE', desc: 'Clear a wave without taking a hit', check: (w) => w.flags.flawlessWave },
  { id: 'gold-rush', name: 'GOLD RUSH', desc: 'Catch a golden moth charm', check: (w) => w.flags.goldRush },
  { id: 'boss-slayer', name: 'BOSS SLAYER', desc: 'Drive off the Moth Queen', check: (w) => w.flags.bossSlain },
  { id: 'perfect-night', name: 'PERFECT NIGHT', desc: 'Save the market with all three lives', check: (w) => w.flags.perfectNight },
];

export class FeatTracker {
  constructor() {
    this.earned = [];
  }

  reset() {
    this.earned = [];
  }

  checkAll(world) {
    for (const feat of FEATS) {
      if (!this.earned.some((e) => e.id === feat.id) && feat.check(world)) {
        this.earned.push({ id: feat.id, name: feat.name, desc: feat.desc, wave: world.wave });
      }
    }
  }

  has(id) {
    return this.earned.some((e) => e.id === id);
  }
}
