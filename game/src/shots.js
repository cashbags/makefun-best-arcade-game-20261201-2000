// shots.js — Screenshot staging, driven by the URL.
// ?shot=cover stages wave 3 mid-action, ?shot=boss stages the wave 8
// Moth Queen fight, ?shot=over stages the game-over screen with its
// final score and death reason. Each scene is built from fixed positions
// by world.stageShot, so a capture taken today and one taken tomorrow
// show the same frame. With no ?shot= the game starts on its title
// screen and plays normally.

export function stageFromURL(world) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot !== 'cover' && shot !== 'boss' && shot !== 'over') return false;
  world.stageShot(shot);
  return true;
}
