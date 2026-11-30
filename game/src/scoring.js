// scoring.js — Points that pay for risk, not for hiding.
// A kill is worth its foe's base points times the combo multiplier.
// The combo climbs by one per kill and holds for COMBO_WINDOW seconds;
// taking a hit resets it to x1, so daring play outscores safe play.
// A moth that slips past the keeper inside NEAR_MISS_R without touching
// pays a near-miss bonus: the game rewards letting danger come close.

import { CFG, ENEMY_DEFS } from './config.js';

export class Scoring {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.kills = 0;
    this.nearMisses = 0;
    this.bestCombo = 1;
  }

  addKill(type) {
    const base = ENEMY_DEFS[type].score;
    this.score += base * this.combo;
    this.kills += 1;
    this.combo += 1;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    this.comboTimer = CFG.COMBO_WINDOW;
    return base * (this.combo - 1);
  }

  addNearMiss() {
    this.score += 25;
    this.nearMisses += 1;
    return 25;
  }

  addBonus(points) {
    this.score += points;
    return points;
  }

  waveBonus(wave, lanternsLit) {
    const bonus = 100 * wave + 150 * lanternsLit;
    this.score += bonus;
    return bonus;
  }

  breakCombo() {
    this.combo = 1;
    this.comboTimer = 0;
  }

  update(dt) {
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }
  }
}
