// Starfall Prospector — the simulation. A seeded star map, a ship with real
// inertia, and the expedition's economy: scan to learn, mine to earn, dock
// to bank, and mind the fuel on every leg.
import { WORLD, SHIP, RUN, STATION, SITE_KINDS, RARE_FINDS, STEP } from './config.js';
import { makeRng } from './random.js';

export const EVENT_SCAN = 1;
export const EVENT_DISCOVER = 2;
export const EVENT_DOCK = 4;
export const EVENT_OVER = 8;
export const EVENT_MINE = 16;

const NAME_A = ['Vel', 'Thar', 'Kor', 'Zel', 'Mar', 'Ostr', 'Bel', 'Dra', 'Sil', 'Nor', 'Tal', 'Ith'];
const NAME_B = ['a', 'os', 'ia', 'un', 'eth', 'ara', 'on', 'is', 'ur', 'ea'];

function siteName(rng) {
  return rng.pick(NAME_A) + rng.pick(NAME_B) + ' ' + rng.int(2, 9);
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** One survey site: a planet or wreck worth reaching. */
function makeSite(rng, id, ring) {
  const kind = rng.pick(SITE_KINDS);
  const angle = rng.range(0, Math.PI * 2);
  const radius = ring === 0 ? rng.range(520, 1050) : ring === 1 ? rng.range(1180, 1680) : rng.range(1780, 2250);
  const x = WORLD.width / 2 + Math.cos(angle) * radius;
  const y = WORLD.height / 2 + Math.sin(angle) * radius * 0.78;
  const oreBase = kind.ore[0] + rng.range(0, kind.ore[1] - kind.ore[0]);
  const ringBonus = ring === 2 ? 1.5 : ring === 1 ? 1.2 : 1.0;
  return {
    id,
    kind: kind.key,
    name: siteName(rng),
    label: kind.name,
    x: Math.max(140, Math.min(WORLD.width - 140, x)),
    y: Math.max(140, Math.min(WORLD.height - 140, y)),
    radius: kind.key === 'gas' ? rng.range(58, 72) : kind.key === 'asteroid' ? rng.range(40, 52) : rng.range(30, 48),
    color: kind.color,
    deep: kind.deep,
    ore: Math.round(oreBase * ringBonus),
    oreMax: Math.round(oreBase * ringBonus),
    unitValue: ring === 2 ? 7 : ring === 1 ? 5 : 4,
    scanValue: Math.round(kind.scan[0] + rng.range(0, kind.scan[1] - kind.scan[0])),
    scanned: false,
    rare: null,
    spin: rng.range(0.05, 0.3),
  };
}

export class World {
  constructor(seed) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    const rng = makeRng(this.seed);
    this.rng = rng;
    this.elapsed = 0;
    this.timeLeft = RUN.clockSeconds;
    this.phase = 'title';
    this.overReason = '';
    this.ship = {
      x: STATION.x + 170,
      y: STATION.y + 115,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 4,
      fuel: SHIP.fuelMax,
    };
    this.ore = 0;
    this.holdValue = 0;
    this.credits = 0;
    this.scannedCount = 0;
    this.discoveries = 0;
    this.banked = 0;
    this.log = [{ time: 0, text: 'Expedition launched from Home Station.' }];
    this.toasts = [];
    this.particles = [];
    this.pulse = null;
    this.pulseEcho = null;
    this.mining = null;
    this.dockCooldown = 0;
    this.adrift = 0;

    // The starfield: three parallax layers, fixed by the seed.
    this.stars = [[], [], []];
    for (let layer = 0; layer < 3; layer += 1) {
      for (let i = 0; i < WORLD.starLayers[layer]; i += 1) {
        this.stars[layer].push({
          x: rng.range(0, WORLD.width),
          y: rng.range(0, WORLD.height),
          size: rng.range(0.6, 1.4 + layer * 0.5),
          twinkle: rng.range(0, Math.PI * 2),
        });
      }
    }

    // Twelve sites in three rings: four near, five mid, three far and rich.
    this.sites = [];
    const rings = [0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2];
    let guard = 0;
    for (let i = 0; i < rings.length; i += 1) {
      let site = makeSite(rng, i, rings[i]);
      while (this.sites.some((s) => Math.hypot(s.x - site.x, s.y - site.y) < 300) && guard < 40) {
        site = makeSite(rng, i, rings[i]);
        guard += 1;
      }
      this.sites.push(site);
    }
    // Hide one rare find each on a mid or outer site: the reason to go far.
    const far = rng.shuffle(this.sites.filter((s) => s.radius < 60).slice(4));
    RARE_FINDS.forEach((find, i) => {
      if (far[i]) far[i].rare = find.key;
    });
  }

  get score() {
    return this.credits + this.scannedCount * 10 + this.discoveries * 50;
  }

  addLog(text) {
    this.log.push({ time: this.elapsed, text });
    if (this.log.length > 40) this.log.shift();
  }

  addToast(text, color = '#ffd94a') {
    this.toasts.push({ text, color, t: 0 });
    if (this.toasts.length > 3) this.toasts.shift();
  }

  addParticles(x, y, vx, vy, count, color, speed = 60) {
    for (let i = 0; i < count; i += 1) {
      const a = this.rng.range(0, Math.PI * 2);
      const s = this.rng.range(speed * 0.3, speed);
      this.particles.push({
        x, y,
        vx: vx + Math.cos(a) * s,
        vy: vy + Math.sin(a) * s,
        life: 0,
        maxLife: this.rng.range(0.3, 0.7),
        color,
        size: this.rng.range(1, 2.6),
      });
    }
    if (this.particles.length > 240) this.particles.splice(0, this.particles.length - 240);
  }

  /** A click in world coordinates: scan the site under it, if it is in range. */
  scanAt(wx, wy) {
    if (this.phase !== 'play' || this.pulse) return 0;
    const site = this.sites.find((s) => Math.hypot(s.x - wx, s.y - wy) < s.radius + 34);
    if (!site) return 0;
    const ship = this.ship;
    if (Math.hypot(site.x - ship.x, site.y - ship.y) > SHIP.scanRange) {
      this.addToast(`${site.name} is out of scan range — fly closer`, '#ff9a7a');
      return 0;
    }
    if (site.scanned) {
      this.addToast(`${site.name} already surveyed`, '#c8d4e0');
      return 0;
    }
    this.pulse = { site, t: 0 };
    return EVENT_SCAN;
  }

  finishScan() {
    const site = this.pulse.site;
    this.pulse = null;
    this.pulseEcho = { site, t: 0 };
    site.scanned = true;
    this.scannedCount += 1;
    this.credits += site.scanValue;
    this.addLog(`Surveyed ${site.name} — ${site.label}, ${site.oreMax} ore, scan paid ${site.scanValue} cr.`);
    this.addToast(`Surveyed ${site.name} · ${site.label}`, '#7ad9ff');
    this.addParticles(site.x, site.y, 0, 0, 26, '#7ad9ff', 130);
    let events = EVENT_SCAN;
    if (site.rare) {
      const find = RARE_FINDS.find((f) => f.key === site.rare);
      this.discoveries += 1;
      if (find.key === 'relic') {
        this.credits += 150;
        this.addLog(`RARE FIND — Alien Relic at ${site.name}! +150 credits.`);
      } else if (find.key === 'beacon') {
        this.ship.fuel = Math.min(SHIP.fuelMax, this.ship.fuel + 30);
        this.addLog(`RARE FIND — Ancient Beacon at ${site.name}! Its reactor tops up +30 fuel.`);
      } else {
        this.ship.fuel = Math.min(SHIP.fuelMax, this.ship.fuel + 20);
        this.addLog(`RARE FIND — Water Ice Cache at ${site.name}! Refined to +20 fuel.`);
      }
      this.addToast(`RARE FIND: ${find.name} — ${find.bonus}`, find.color);
      this.addParticles(site.x, site.y, 0, 0, 40, find.color, 180);
      events |= EVENT_DISCOVER;
    }
    return events;
  }

  endRun(reason) {
    if (this.phase === 'over') return EVENT_OVER;
    this.phase = 'over';
    this.overReason = reason;
    this.addLog(`Expedition over — ${reason}. Final score ${this.score}.`);
    return EVENT_OVER;
  }

  /** Advance the simulation one fixed step. `input` is {x, y, mine}. */
  step(dt, input) {
    const ship = this.ship;
    for (const toast of this.toasts) toast.t += dt;
    this.toasts = this.toasts.filter((t) => t.t < 3.2);
    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
    if (this.dockCooldown > 0) this.dockCooldown -= dt;
    if (this.pulseEcho) {
      this.pulseEcho.t += dt;
      if (this.pulseEcho.t > 1.2) this.pulseEcho = null;
    }

    if (this.phase === 'title') {
      // A slow drift behind the title, so the map is alive before launch.
      ship.angle += dt * 0.1;
      return 0;
    }
    if (this.phase === 'over') return 0;

    this.elapsed += dt;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      return this.endRun('Time up — the survey window closed');
    }

    // Thrust: a vector from the keys, inertia and drift doing the rest.
    let events = 0;
    const mag = Math.hypot(input.x, input.y);
    if (mag > 0 && ship.fuel > 0) {
      const ax = (input.x / mag) * SHIP.accel;
      const ay = (input.y / mag) * SHIP.accel;
      ship.vx += ax * dt;
      ship.vy += ay * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.thrustBurn * dt);
      ship.angle = Math.atan2(ship.vy, ship.vx);
      const bx = ship.x - Math.cos(ship.angle) * SHIP.radius;
      const by = ship.y - Math.sin(ship.angle) * SHIP.radius;
      this.addParticles(bx, by, -ship.vx * 0.15, -ship.vy * 0.15, 2, '#ffb84a', 50);
      if (ship.fuel <= 0) {
        this.addLog('Fuel exhausted — the ship is adrift.');
        this.addToast('OUT OF FUEL', '#ff7a6a');
      }
    }
    const drag = 1 - SHIP.drag * dt;
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x = Math.max(20, Math.min(WORLD.width - 20, ship.x + ship.vx * dt));
    ship.y = Math.max(20, Math.min(WORLD.height - 20, ship.y + ship.vy * dt));

    // The scan pulse travels out, then the survey lands.
    if (this.pulse) {
      this.pulse.t += dt;
      if (this.pulse.t >= 0.9) events |= this.finishScan();
    }

    // Mining: hold E beside a site with ore left.
    const near = this.sites.find((s) => s.ore > 0 && Math.hypot(s.x - ship.x, s.y - ship.y) < s.radius + SHIP.mineRange);
    if (input.mine && near && this.ore < SHIP.holdMax) {
      if (!this.mining || this.mining.site !== near) this.mining = { site: near, progress: 0 };
      this.mining.progress += dt;
      if (this.mining.progress >= 1.1) {
        this.mining.progress = 0;
        const chunk = Math.min(6, near.ore, SHIP.holdMax - this.ore);
        near.ore -= chunk;
        this.ore += chunk;
        this.holdValue += chunk * near.unitValue;
        this.addParticles(near.x, near.y, 0, 0, 6, '#ffd94a', 70);
        events |= EVENT_MINE;
        if (near.ore <= 0) this.addLog(`${near.name} mined out.`);
      }
    } else {
      this.mining = null;
    }

    // Docking at home: bank the hold, refuel, and fly out again.
    const docked = Math.hypot(STATION.x - ship.x, STATION.y - ship.y) < STATION.dockRange;
    if (docked && this.dockCooldown <= 0 && (this.ore > 0 || ship.fuel < SHIP.fuelMax - 1)) {
      let text = 'Docked at Home Station';
      if (this.ore > 0) {
        const paid = this.holdValue + RUN.bankBonus;
        this.credits += paid;
        this.banked += this.ore;
        text += ` — banked ${this.ore} ore for ${paid} credits`;
        this.ore = 0;
        this.holdValue = 0;
      }
      if (ship.fuel < SHIP.fuelMax - 1) {
        ship.fuel = SHIP.fuelMax;
        text += ' · tanks refilled';
      }
      this.addLog(`${text}.`);
      this.addToast(text, '#8aff9a');
      this.dockCooldown = 2;
      events |= EVENT_DOCK;
    }

    // Out of fuel: the ship drifts, and the expedition is called off after
    // a few seconds adrift — no rescue, no more surveying.
    if (ship.fuel <= 0) {
      this.adrift += dt;
      if (this.adrift > 4) {
        return events | this.endRun('Out of fuel — adrift among the stars');
      }
    } else {
      this.adrift = 0;
    }
    return events;
  }
}

export { formatClock, STEP };
