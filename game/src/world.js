// world.js — The whole game state in one place, and the only file that
// knows the rules: waves spawn, moths hunt lanterns, the keeper swats,
// points pay for risk, and every death names its reason. update() runs
// on a fixed 1/60 s step, so a replay with the same seed plays the same
// way every time. stageShot() builds the three screenshot scenes from
// fixed positions (no randomness), so the captures never change.

import { CFG, ENEMY_DEFS, POWERUP_DEFS, POWERUP_TYPES, POWERUP_DROP_CHANCE } from './config.js';
import { makeRng } from './rng.js';
import { Player } from './player.js';
import { makeEnemy, spawnPosition, updateEnemy } from './enemies.js';
import { waveSpec, waveTitle, WAVE_COUNT } from './waves.js';
import { Scoring } from './scoring.js';
import { FeatTracker } from './feats.js';
import { Sfx } from './audio.js';

export class World {
  constructor(seed) {
    this.seed = seed || 20261201;
    this.rng = makeRng(this.seed);
    this.player = new Player();
    this.scoring = new Scoring();
    this.feats = new FeatTracker();
    this.sfx = new Sfx();
    this.reset();
  }

  reset() {
    this.state = 'title';
    this.enemies = [];
    this.bolts = [];
    this.powerups = [];
    this.particles = [];
    this.spawnQueue = [];
    this.spawnClock = 0;
    this.lanterns = [true, true, true];
    this.lives = CFG.START_LIVES;
    this.wave = 0;
    this.spec = null;
    this.time = 0;
    this.deathReason = '';
    this.victory = false;
    this.banner = { text: '', timer: 0 };
    this.hitsThisWave = 0;
    this.flags = { lanternSaver: false, flawlessWave: false, goldRush: false, bossSlain: false, perfectNight: false };
    this.powerupsState = { slow: 0 };
    this.player.reset();
    this.scoring.reset();
    this.feats.reset();
  }

  get powerupsTimers() {
    return this.powerupsState;
  }

  get powerupsActive() {
    return this.powerupsState;
  }

  startGame() {
    this.reset();
    this.state = 'playing';
    this.startWave(1);
  }

  startWave(n) {
    this.wave = n;
    this.spec = waveSpec(n);
    this.spawnQueue = this.spec.list.map((s) => ({ type: s.type, delay: s.delay }));
    this.spawnClock = 0;
    this.hitsThisWave = 0;
    this.banner = { text: `WAVE ${n} — ${waveTitle(n)}`, timer: 2.2 };
  }

  queueSpawn(type, delay) {
    this.spawnQueue.push({ type, delay });
  }

  spawnEnemy(type) {
    const pos = spawnPosition(type, this.rng, this);
    const e = makeEnemy(type, pos.x, pos.y, this.rng);
    if (type === 'gnat') {
      for (let i = 0; i < 5; i++) {
        const g = makeEnemy('gnat', pos.x + this.rng.range(-30, 30), pos.y + this.rng.range(-14, 14), this.rng);
        this.enemies.push(g);
      }
      return;
    }
    this.enemies.push(e);
  }

  update(dt, input) {
    this.time += dt;
    if (this.banner.timer > 0) this.banner.timer -= dt;
    if (this.state === 'title') {
      if (input.wasPressed('Enter') || input.clicked) {
        this.sfx.ensure();
        this.startGame();
      }
      return;
    }
    if (this.state === 'over') {
      if (input.wasPressed('KeyR') || input.clicked) {
        this.sfx.ensure();
        this.startGame();
      }
      return;
    }
    // playing
    this.sfx.ensure();
    if (this.powerupsState.slow > 0) this.powerupsState.slow -= dt;
    this.player.update(dt, input, this);
    this.scoring.update(dt);
    this.updateSpawns(dt);
    for (const e of this.enemies) updateEnemy(e, dt, this);
    this.updateBolts(dt);
    this.updatePowerups(dt);
    this.updateParticles(dt);
    this.checkLanternArrivals();
    this.checkKeeperCollisions();
    this.checkNearMisses();
    this.enemies = this.enemies.filter((e) => e.y < CFG.H + 40 && e.x > -80 && e.x < CFG.W + 80);
    this.feats.checkAll(this);
    if (this.spawnQueue.length === 0 && this.enemies.length === 0) this.clearWave();
  }

  updateSpawns(dt) {
    this.spawnClock += dt;
    while (this.spawnQueue.length > 0 && this.spawnQueue[0].delay <= this.spawnClock) {
      const next = this.spawnQueue.shift();
      this.spawnEnemy(next.type);
    }
  }

  updateBolts(dt) {
    for (const b of this.bolts) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - b.x, e.y - b.y);
        if (d < e.r + b.r) {
          b.life = 0;
          e.hp -= 1;
          e.flash = 0.12;
          if (e.hp <= 0) this.killEnemy(e, 'bolt');
          break;
        }
      }
    }
    this.bolts = this.bolts.filter((b) => b.life > 0 && b.y > -20 && b.y < CFG.H + 20 && b.x > -20 && b.x < CFG.W + 20);
  }

  updatePowerups(dt) {
    for (const p of this.powerups) {
      p.y += 46 * dt;
      p.t += dt;
      const d = Math.hypot(p.x - this.player.x, p.y - this.player.y);
      if (d < 34) {
        p.taken = true;
        this.applyPowerup(p.type);
      }
    }
    this.powerups = this.powerups.filter((p) => !p.taken && p.y < CFG.H + 20);
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  resolveSwat(player) {
    this.sfx.swat();
    const radius = player.swatRadius();
    const cx = player.x;
    const cy = player.y - 20;
    let hitAny = false;
    for (const e of [...this.enemies]) {
      const d = Math.hypot(e.x - cx, e.y - cy);
      if (d > radius + e.r) continue;
      const angle = Math.atan2(e.y - cy, e.x - cx);
      const up = -Math.PI / 2;
      let diff = Math.abs(angle - up);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > player.swatArc / 2 + 0.35) continue;
      hitAny = true;
      e.hp -= 1;
      e.flash = 0.12;
      if (e.hp <= 0) this.killEnemy(e, 'swat');
    }
    if (!hitAny) this.scoring.breakCombo();
  }

  killEnemy(e, cause) {
    const idx = this.enemies.indexOf(e);
    if (idx >= 0) this.enemies.splice(idx, 1);
    const gained = this.scoring.addKill(e.type);
    this.feats.checkAll(this);
    this.burst(e.x, e.y, ENEMY_DEFS[e.type].color, e.type === 'queen' ? 26 : 10);
    this.sfx.kill();
    if (e.type === 'queen') {
      this.flags.bossSlain = true;
      this.scoring.addBonus(500);
    }
    if (cause === 'swat' || cause === 'bolt') {
      if (this.rng.chance(POWERUP_DROP_CHANCE)) {
        this.powerups.push({ type: this.rng.pick(POWERUP_TYPES), x: e.x, y: e.y, t: 0, taken: false });
      }
    }
    void gained;
  }

  applyPowerup(type) {
    this.sfx.power();
    if (type === 'double') this.player.charms.double = POWERUP_DEFS.double.duration;
    else if (type === 'wide') this.player.charms.wide = POWERUP_DEFS.wide.duration;
    else if (type === 'slow') this.powerupsState.slow = POWERUP_DEFS.slow.duration;
    else if (type === 'oil') {
      const out = this.lanterns.indexOf(false);
      if (out >= 0) this.lanterns[out] = true;
      else this.scoring.addBonus(200);
    } else if (type === 'golden') {
      this.scoring.addBonus(500);
      this.scoring.combo += 2;
      this.flags.goldRush = true;
    }
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(40, 220);
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: this.rng.range(0.3, 0.8), color, r: this.rng.range(2, 5) });
    }
  }

  checkLanternArrivals() {
    for (const e of [...this.enemies]) {
      if (e.type === 'queen' || e.type === 'cinder') continue;
      for (let i = 0; i < 3; i++) {
        if (!this.lanterns[i]) continue;
        const d = Math.hypot(e.x - CFG.LANTERN_XS[i], e.y - CFG.LANTERN_Y);
        if (d < 30) {
          this.enemies.splice(this.enemies.indexOf(e), 1);
          this.snuffLantern(i, e.type);
          break;
        }
      }
    }
  }

  snuffLantern(i, type) {
    this.lanterns[i] = false;
    this.scoring.breakCombo();
    this.burst(CFG.LANTERN_XS[i], CFG.LANTERN_Y, '#5a4a6a', 12);
    this.sfx.hit();
    if (this.lanterns.every((lit) => !lit)) {
      const label = ENEMY_DEFS[type].label;
      this.gameOver(`The last lantern went dark — a ${label.toLowerCase()} snuffed it.`);
    }
  }

  checkKeeperCollisions() {
    for (const e of [...this.enemies]) {
      const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (d < e.r + CFG.KEEPER_R - 4) {
        this.enemies.splice(this.enemies.indexOf(e), 1);
        this.damageKeeper(`A ${ENEMY_DEFS[e.type].label.toLowerCase()} struck the keeper.`);
      }
    }
  }

  checkNearMisses() {
    for (const e of this.enemies) {
      if (e.scored) continue;
      const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (d < CFG.NEAR_MISS_R && d >= e.r + CFG.KEEPER_R - 4) {
        e.scored = true;
        this.scoring.addNearMiss();
      }
    }
  }

  damageKeeper(reason) {
    this.lives -= 1;
    this.hitsThisWave += 1;
    this.scoring.breakCombo();
    this.burst(this.player.x, this.player.y, '#ff5d5d', 14);
    this.sfx.hit();
    if (this.lives <= 0) this.gameOver(reason);
  }

  clearWave() {
    const lit = this.lanterns.filter(Boolean).length;
    const bonus = this.scoring.waveBonus(this.wave, lit);
    if (lit === 3) this.flags.lanternSaver = true;
    if (this.hitsThisWave === 0) this.flags.flawlessWave = true;
    this.sfx.waveClear();
    this.feats.checkAll(this);
    void bonus;
    if (this.wave >= WAVE_COUNT) {
      this.victory = true;
      if (this.lives === CFG.START_LIVES) this.flags.perfectNight = true;
      this.feats.checkAll(this);
      this.gameOver('THE MARKET IS SAVED — every lantern still burns.');
      return;
    }
    this.startWave(this.wave + 1);
  }

  gameOver(reason) {
    this.state = 'over';
    this.deathReason = reason;
    this.sfx.over();
  }

  lanternsLit() {
    return this.lanterns.filter(Boolean).length;
  }

  // Staged scenes for the screenshots: fixed positions, no randomness.
  stageShot(name) {
    this.reset();
    if (name === 'cover') {
      this.state = 'playing';
      this.wave = 3;
      this.spec = waveSpec(3);
      this.scoring.score = 1250;
      this.scoring.combo = 4;
      this.scoring.bestCombo = 6;
      this.scoring.kills = 23;
      this.scoring.nearMisses = 3;
      this.lives = 3;
      this.player.x = 480;
      this.player.swatTimer = 0.12;
      this.banner = { text: 'WAVE 3 — WISP LIGHT', timer: 1.4 };
      this.enemies = [
        { type: 'ember', x: 240, y: 170, vx: 0, vy: 40, hp: 1, r: 13, t: 0.4, seed: 1, targetLantern: 0, spawnTimer: 0, scored: false, flash: 0 },
        { type: 'soot', x: 620, y: 210, vx: -40, vy: 120, hp: 1, r: 11, t: 0.9, seed: 2, targetLantern: -1, spawnTimer: 0, scored: false, flash: 0 },
        { type: 'wisp', x: 350, y: 315, vx: 60, vy: 60, hp: 1, r: 10, t: 1.2, seed: 3, targetLantern: -1, spawnTimer: 0, scored: false, flash: 0 },
        { type: 'ember', x: 720, y: 300, vx: 0, vy: 50, hp: 1, r: 13, t: 0.2, seed: 4, targetLantern: 2, spawnTimer: 0, scored: false, flash: 0 },
        { type: 'cinder', x: 180, y: CFG.GROUND_Y - 12, vx: 42, vy: 0, hp: 2, r: 15, t: 0.7, seed: 5, targetLantern: -1, spawnTimer: 0, scored: false, flash: 0 },
        { type: 'gnat', x: 800, y: 180, vx: 30, vy: 150, hp: 1, r: 6, t: 1.5, seed: 6, targetLantern: -1, spawnTimer: 0, scored: true, flash: 0 },
        { type: 'gnat', x: 828, y: 205, vx: 20, vy: 150, hp: 1, r: 6, t: 1.1, seed: 7, targetLantern: -1, spawnTimer: 0, scored: true, flash: 0 },
      ];
      this.bolts = [{ x: 480, y: 420, vx: 60, vy: -516, r: 5, life: 1.0 }];
      this.powerups = [{ type: 'golden', x: 560, y: 340, t: 0.3, taken: false }];
      this.particles = [];
    } else if (name === 'boss') {
      this.state = 'playing';
      this.wave = 8;
      this.spec = waveSpec(8);
      this.scoring.score = 4860;
      this.scoring.combo = 6;
      this.scoring.bestCombo = 9;
      this.scoring.kills = 74;
      this.scoring.nearMisses = 8;
      this.lives = 2;
      this.lanterns = [true, false, true];
      this.player.x = 430;
      this.player.charms.double = 6;
      this.banner = { text: 'WAVE 8 — THE MOTH QUEEN', timer: 0 };
      this.enemies = [
        { type: 'queen', x: 480, y: 190, vx: 40, vy: 10, hp: 18, r: 44, t: 0.5, seed: 1, targetLantern: -1, spawnTimer: 1.2, scored: false, flash: 0 },
        { type: 'ember', x: 300, y: 280, vx: 0, vy: 50, hp: 1, r: 13, t: 0.3, seed: 2, targetLantern: 0, spawnTimer: 0, scored: false, flash: 0 },
        { type: 'soot', x: 660, y: 250, vx: -50, vy: 130, hp: 1, r: 11, t: 0.8, seed: 3, targetLantern: -1, spawnTimer: 0, scored: false, flash: 0 },
        { type: 'wisp', x: 560, y: 330, vx: 70, vy: 60, hp: 1, r: 10, t: 1.4, seed: 4, targetLantern: -1, spawnTimer: 0, scored: false, flash: 0 },
        { type: 'ember', x: 180, y: 320, vx: 0, vy: 45, hp: 1, r: 13, t: 0.6, seed: 5, targetLantern: 0, spawnTimer: 0, scored: false, flash: 0 },
      ];
      this.bolts = [
        { x: 430, y: 430, vx: -40, vy: -518, r: 5, life: 1.0 },
        { x: 452, y: 430, vx: 30, vy: -518, r: 5, life: 1.0 },
      ];
      this.particles = [];
    } else if (name === 'over') {
      this.state = 'over';
      this.wave = 6;
      this.scoring.score = 5320;
      this.scoring.combo = 1;
      this.scoring.bestCombo = 8;
      this.scoring.kills = 61;
      this.scoring.nearMisses = 7;
      this.lives = 0;
      this.lanterns = [false, false, false];
      this.victory = false;
      this.deathReason = 'The last lantern went dark — a soot moth snuffed it.';
      this.feats.earned = [
        { id: 'first-light', name: 'FIRST LIGHT', desc: 'Swat your first moth', wave: 1 },
        { id: 'combo-5', name: 'COMBO x5', desc: 'Reach a x5 combo', wave: 2 },
        { id: 'near-miss-5', name: 'CLOSE SHAVE', desc: 'Five near misses in one night', wave: 4 },
        { id: 'night-owl', name: 'NIGHT OWL', desc: 'Reach wave 5', wave: 5 },
      ];
      this.enemies = [];
      this.bolts = [];
      this.powerups = [];
      this.particles = [];
    }
  }
}
