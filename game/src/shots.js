// The screenshot scenes behind ?shot=start|play|discover|end. Each one plays
// the real rules forward from a fresh world for a fixed stretch, steered by a
// simple autopilot (fly to the nearest unscanned site, scan it, mine beside
// it, bank at Home Station when the hold is full or the tanks run low), so
// the frame is what a short game really looks like and the same seed always
// gives the same frame.
import { SHIP, STATION, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 55;
const END_LIMIT_SECONDS = 320;
const SAMPLE = STEP;

/** Thrust toward a point, braking as it arrives, from the ship's velocity. */
function steer(world, tx, ty) {
  const ship = world.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 26) return { x: 0, y: 0, mine: false };
  const want = Math.min(SHIP.maxSpeed, dist * 0.9);
  const dvx = (dx / dist) * want - ship.vx;
  const dvy = (dy / dist) * want - ship.vy;
  const m = Math.hypot(dvx, dvy);
  if (m < 25) return { x: 0, y: 0, mine: false };
  return { x: dvx / m, y: dvy / m, mine: false };
}

function nearestUnscanned(world) {
  let best = null;
  let bd = Infinity;
  for (const site of world.sites) {
    if (site.scanned) continue;
    const d = Math.hypot(site.x - world.ship.x, site.y - world.ship.y);
    if (d < bd) {
      bd = d;
      best = site;
    }
  }
  return best;
}

function nearestOre(world) {
  let best = null;
  let bd = Infinity;
  for (const site of world.sites) {
    if (site.ore <= 0) continue;
    const d = Math.hypot(site.x - world.ship.x, site.y - world.ship.y);
    if (d < bd) {
      bd = d;
      best = site;
    }
  }
  return best;
}

/** One autopilot decision: where to fly, whether to mine, whether to scan. */
function autopilot(world) {
  const ship = world.ship;
  if (ship.fuel < 22 || world.ore >= SHIP.holdMax - 6) {
    return steer(world, STATION.x, STATION.y);
  }
  const target = nearestUnscanned(world) || nearestOre(world);
  if (!target) return steer(world, STATION.x, STATION.y);
  const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
  if (!target.scanned && dist < SHIP.scanRange && !world.pulse) {
    world.scanAt(target.x, target.y);
  }
  if (target.scanned && target.ore > 0 && dist < target.radius + SHIP.mineRange) {
    return { x: 0, y: 0, mine: true };
  }
  return steer(world, target.x, target.y);
}

/**
 * Set `world` to the named scene (start, play, discover or end; any other
 * name is start) and return the screen to draw over it and the best score
 * to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'discover' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) world.step(SAMPLE, { x: 0, y: 0, mine: false });
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.phase = 'play';
  if (name === 'discover') {
    const rare = world.sites.find((s) => s.rare);
    let scanned = false;
    for (let i = 0; i < 240 / SAMPLE; i += 1) {
      if (world.phase === 'over') break;
      if (!scanned && rare.scanned) {
        scanned = true;
        // Linger a moment: the scan echo is still fading and the discovery
        // toast has landed.
        for (let j = 0; j < 0.6 / SAMPLE; j += 1) world.step(SAMPLE, { x: 0, y: 0, mine: false });
        break;
      }
      const input = steer(world, rare.x, rare.y);
      const dist = Math.hypot(rare.x - world.ship.x, rare.y - world.ship.y);
      if (!rare.scanned && dist < SHIP.scanRange && !world.pulse) world.scanAt(rare.x, rare.y);
      world.step(SAMPLE, input);
    }
    return { screen: world.phase === 'over' ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / SAMPLE; i += 1) {
    if (world.phase === 'over') break;
    world.step(SAMPLE, autopilot(world));
  }
  return { screen: world.phase === 'over' ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}
