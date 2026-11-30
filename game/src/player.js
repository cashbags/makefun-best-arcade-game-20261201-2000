// player.js — The lantern keeper. One job: move, swat, shoot.
// The keeper walks the market floor (arrows / WASD, or the mouse).
// Space or a click swings the paper fan: every foe inside the swat arc
// in front of the keeper takes a hit the same frame. Light bolts fire
// on their own at the nearest moth above, so the keeper is never
// defenceless while moving. Charm timers (double flame, wide fan) live
// here and tick down in update().

import { CFG } from './config.js';

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = CFG.W / 2;
    this.y = CFG.KEEPER_Y;
    this.swatTimer = 0;
    this.swatCooldown = 0;
    this.boltTimer = 0.4;
    this.swatArc = CFG.SWAT_ARC;
    this.charms = { double: 0, wide: 0 };
    this.facing = -1;
  }

  swatRadius() {
    return this.charms.wide > 0 ? CFG.SWAT_RADIUS * 1.5 : CFG.SWAT_RADIUS;
  }

  update(dt, input, world) {
    let dir = 0;
    if (input.down('ArrowLeft') || input.down('KeyA')) dir -= 1;
    if (input.down('ArrowRight') || input.down('KeyD')) dir += 1;
    if (input.mouseX !== null && !input.down('ArrowLeft') && !input.down('KeyA') && !input.down('ArrowRight') && !input.down('KeyD')) {
      const dx = input.mouseX - this.x;
      if (Math.abs(dx) > 6) dir = dx > 0 ? 1 : -1;
    }
    this.x += dir * CFG.KEEPER_SPEED * dt;
    if (this.x < 30) this.x = 30;
    if (this.x > CFG.W - 30) this.x = CFG.W - 30;
    if (dir !== 0) this.facing = dir;

    if (this.swatCooldown > 0) this.swatCooldown -= dt;
    if (this.swatTimer > 0) this.swatTimer -= dt;
    if (this.charms.double > 0) this.charms.double -= dt;
    if (this.charms.wide > 0) this.charms.wide -= dt;

    if ((input.wasPressed('Space') || input.clicked) && this.swatCooldown <= 0) {
      this.swat(world);
    }

    const interval = this.charms.double > 0 ? CFG.BOLT_INTERVAL / 2 : CFG.BOLT_INTERVAL;
    this.boltTimer -= dt;
    if (this.boltTimer <= 0) {
      this.boltTimer = interval;
      this.fireBolt(world);
    }
  }

  swat(world) {
    this.swatCooldown = CFG.SWAT_COOLDOWN;
    this.swatTimer = 0.18;
    world.resolveSwat(this);
  }

  fireBolt(world) {
    let target = null;
    let best = Infinity;
    for (const e of world.enemies) {
      if (e.y >= this.y) continue;
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d < best) {
        best = d;
        target = e;
      }
    }
    const angle = target ? Math.atan2(target.y - this.y, target.x - this.x) : -Math.PI / 2;
    world.bolts.push({
      x: this.x,
      y: this.y - 26,
      vx: Math.cos(angle) * CFG.BOLT_SPEED,
      vy: Math.sin(angle) * CFG.BOLT_SPEED,
      r: CFG.BOLT_R,
      life: 1.4,
    });
  }
}
