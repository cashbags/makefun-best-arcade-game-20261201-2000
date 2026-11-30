// waves.js — Eight waves of escalating patterns, one table.
// Wave 1 teaches the single rule (ember moths drift at the lanterns).
// Each later wave adds a foe type, tightens the spawn interval, and
// mixes patterns: divers, crawlers, sine wisps, gnat clouds. Wave 8 is
// the Moth Queen with an escort. The spawn list is built from the wave
// seed alone, so a wave always plays the same way for the same seed.

import { makeRng } from './rng.js';

export const WAVE_COUNT = 8;

function waveMix(n) {
  if (n === 1) return ['ember'];
  if (n === 2) return ['ember', 'soot'];
  if (n === 3) return ['ember', 'soot', 'wisp'];
  if (n === 4) return ['ember', 'soot', 'wisp', 'cinder'];
  if (n === 5) return ['ember', 'soot', 'wisp', 'cinder', 'gnat'];
  if (n === 6) return ['soot', 'wisp', 'cinder', 'gnat', 'ember'];
  if (n === 7) return ['soot', 'cinder', 'gnat', 'wisp', 'ember'];
  return ['queen'];
}

export function waveSpec(n) {
  const rng = makeRng(1000 + n * 77);
  const mix = waveMix(n);
  const count = n === 8 ? 1 : 6 + 3 * n;
  const interval = Math.max(0.55, 1.5 - n * 0.11);
  const list = [];
  if (n === 8) {
    list.push({ type: 'queen', delay: 0.5 });
    for (let i = 0; i < 10; i++) {
      list.push({ type: rng.pick(['ember', 'soot', 'wisp']), delay: 1.2 + i * 1.6 });
    }
    return { wave: n, count: list.length, interval, list, boss: true };
  }
  for (let i = 0; i < count; i++) {
    const type = i < mix.length ? mix[i] : rng.pick(mix);
    list.push({ type, delay: 0.6 + i * interval + rng.range(0, 0.3) });
  }
  return { wave: n, count: list.length, interval, list, boss: false };
}

export function waveTitle(n) {
  const titles = {
    1: 'FIRST FLUTTER',
    2: 'SOOT ON THE WIND',
    3: 'WISP LIGHT',
    4: 'CINDERS CRAWL',
    5: 'GNAT CLOUD',
    6: 'THE SWARM THICKENS',
    7: 'DARK BEFORE DAWN',
    8: 'THE MOTH QUEEN',
  };
  return titles[n] || `WAVE ${n}`;
}
