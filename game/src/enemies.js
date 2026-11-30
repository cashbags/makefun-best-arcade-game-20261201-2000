// enemies.js — Six moth-foes, each with one readable behaviour.
// Ember moths drift down and home on the nearest lit lantern. Soot moths
// dive at the keeper. Cinder beetles crawl the market floor and take two
// hits. Wisps ride a sine wave. Gnats arrive as a cloud of five. The
// Moth Queen sweeps the sky and births ember moths. Every foe is one
// object with a type, a position and a clock; update() moves it, and the
// world decides what happens when it arrives somewhere.

import { CFG, ENEMY_DEFS } from './config.js';

export function makeEnemy(type, x, y, rng) {
  const def = ENEMY_DEFS[type];
  return {
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: def.hp,
    r: def.r,
    t: rng ? rng.range(0, Math.PI * 2) : 0,
    seed: rng ? rng.range(0, 100) : 0,
    targetLantern: -1,
    spawnTimer: 2.5,
    scored: false,
    flash: 0,
  };
}

export function spawnPosition(type, rng, world) {
  if (type === 'cinder') {
    return { x: rng.chance(0.5) ? -20 : CFG.W + 20, y: CFG.GROUND_Y - 12 };
  }
  if (type === 'queen') {
    return { x: CFG.W / 2, y: 150 };
  }
  return { x: rng.range(60, CFG.W - 60), y: -24 };
}

export function pickLantern(world, rng) {
  const lit = world.lanterns.map((lit, i) => (lit ? i : -1)).filter((i) => i >= 0);
  if (lit.length === 0) return -1;
  return lit[Math.floor(rng.next() * lit.length)];
}

export function updateEnemy(e, dt, world) {
  const def = ENEMY_DEFS[e.type];
  const slow = world.powerupsState.slow > 0 ? 0.5 : 1;
  e.t += dt;
  if (e.flash > 0) e.flash -= dt;
  if (e.type === 'ember') {
    if (e.targetLantern < 0 || !world.lanterns[e.targetLantern]) {
      e.targetLantern = pickLantern(world, world.rng);
    }
    const tx = e.targetLantern >= 0 ? CFG.LANTERN_XS[e.targetLantern] : e.x;
    const ty = CFG.LANTERN_Y;
    const dx = tx - e.x;
    const dy = ty - e.y;
    const d = Math.hypot(dx, dy) || 1;
    e.vx = (dx / d) * def.speed * slow;
    e.vy = (dy / d) * def.speed * slow + 14 * Math.sin(e.t * 2 + e.seed);
  } else if (e.type === 'soot') {
    const dx = world.player.x - e.x;
    const dy = world.player.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    e.vx = (dx / d) * def.speed * slow;
    e.vy = (dy / d) * def.speed * slow;
  } else if (e.type === 'cinder') {
    const dir = e.x < CFG.W / 2 ? 1 : -1;
    e.vx = dir * def.speed * slow;
    e.vy = 0;
    e.y = CFG.GROUND_Y - 12 + Math.sin(e.t * 6) * 2;
  } else if (e.type === 'wisp') {
    e.vy = def.speed * 0.7 * slow;
    e.vx = Math.cos(e.t * 3 + e.seed) * 130 * slow;
  } else if (e.type === 'gnat') {
    e.vy = def.speed * slow;
    e.vx = Math.sin(e.t * 7 + e.seed) * 70 * slow;
  } else if (e.type === 'queen') {
    e.vx = Math.cos(e.t * 0.7) * 120 * slow;
    e.vy = Math.sin(e.t * 1.3) * 26 * slow;
    e.spawnTimer -= dt;
    if (e.spawnTimer <= 0) {
      e.spawnTimer = 2.5;
      world.queueSpawn('ember', 0);
    }
  }
  e.x += e.vx * dt;
  e.y += e.vy * dt;
}
