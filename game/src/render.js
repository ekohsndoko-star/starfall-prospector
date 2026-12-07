// Starfall Prospector — everything the player sees, drawn in code on one
// canvas: the star map, the sites, the ship and its wake, and the HUD with
// the fuel gauge, the hold, the credits, the clock and the discovery log.
import { WORLD, SHIP, STATION, RUN } from './config.js';
import { formatClock } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

// Deterministic speckles per site, so a planet keeps its face between frames.
function hash01(siteId, n) {
  const v = Math.sin(siteId * 7919 + n * 104729) * 43758.5453;
  return v - Math.floor(v);
}

function drawPlanet(ctx, site, time) {
  const { x, y, radius: r } = site;
  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  grad.addColorStop(0, site.color);
  grad.addColorStop(1, site.deep);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (site.kind === 'gas') {
    for (let i = -3; i <= 3; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,200,0.35)' : 'rgba(120,80,50,0.3)';
      ctx.fillRect(x - r, y + i * r * 0.28 - r * 0.12, r * 2, r * 0.24);
    }
  } else if (site.kind === 'volcanic') {
    ctx.strokeStyle = 'rgba(255,140,40,0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const a = hash01(site.id, i) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2);
      ctx.lineTo(x + Math.cos(a + 0.7) * r * 0.85, y + Math.sin(a + 0.7) * r * 0.85);
      ctx.stroke();
    }
  } else if (site.kind === 'ocean') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + (hash01(site.id, i) - 0.5) * r, y + (hash01(site.id, i + 9) - 0.5) * r, r * 0.45, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.kind === 'ice' || site.kind === 'desert') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(x + (hash01(site.id, i) - 0.5) * r * 1.2, y + (hash01(site.id, i + 5) - 0.5) * r * 1.2, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.kind === 'derelict') {
    ctx.fillStyle = 'rgba(30,34,40,0.9)';
    ctx.fillRect(x - r * 0.7, y - r * 0.16, r * 1.4, r * 0.32);
    ctx.fillStyle = (Math.floor(time * 2) % 2 === 0) ? '#ff5a4a' : '#7a2a22';
    ctx.beginPath();
    ctx.arc(x + r * 0.5, y - r * 0.3, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === 'asteroid') {
    ctx.fillStyle = site.deep;
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(x + (hash01(site.id, i) - 0.5) * r * 1.4, y + (hash01(site.id, i + 7) - 0.5) * r * 1.4, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  if (site.kind === 'ringed') {
    ctx.strokeStyle = 'rgba(220,205,255,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // A scanned site wears its name; an unscanned one only a question mark.
  ctx.fillStyle = site.scanned ? '#dfe9f2' : 'rgba(223,233,242,0.55)';
  ctx.font = '12px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(site.scanned ? site.name : '?', x, y + r + 16);
  if (site.scanned && site.rare) {
    ctx.fillStyle = '#ffd94a';
    ctx.fillText('◆ RARE', x, y + r + 30);
  }
  if (site.scanned && site.ore > 0) {
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(`${site.ore} ore`, x, y + r + (site.rare ? 44 : 30));
  }
}

function drawStation(ctx, time) {
  const { x, y, radius: r } = STATION;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.15);
  ctx.strokeStyle = '#8aff9a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#3a7a44';
    ctx.fillRect(-4, -r, 8, r * 0.45);
  }
  ctx.restore();
  ctx.fillStyle = '#8aff9a';
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HOME STATION', x, y + r + 16);
}

function drawShip(ctx, ship, thrusting, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (thrusting) {
    const flick = 14 + Math.sin(time * 40) * 5;
    ctx.fillStyle = '#ffb84a';
    ctx.beginPath();
    ctx.moveTo(-SHIP.radius, 6);
    ctx.lineTo(-SHIP.radius - flick, 0);
    ctx.lineTo(-SHIP.radius, -6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#f2f5f8';
  ctx.beginPath();
  ctx.moveTo(SHIP.radius + 6, 0);
  ctx.lineTo(-SHIP.radius, 9);
  ctx.lineTo(-SHIP.radius * 0.45, 0);
  ctx.lineTo(-SHIP.radius, -9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff7a4a';
  ctx.beginPath();
  ctx.moveTo(SHIP.radius * 0.5, 0);
  ctx.lineTo(-SHIP.radius * 0.3, 4);
  ctx.lineTo(-SHIP.radius * 0.3, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7ad9ff';
  ctx.beginPath();
  ctx.arc(2, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  resize(w, h, dpr) {
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;
  }

  draw(world, screen, ui) {
    const ctx = this.ctx;
    const { w, h } = this;
    const time = ui.time;
    const ship = world.ship;

    // Deep space.
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#05070f');
    bg.addColorStop(1, '#0a1024');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Camera follows the ship, clamped to the map.
    const camX = Math.max(0, Math.min(WORLD.width - w, ship.x - w / 2));
    const camY = Math.max(0, Math.min(WORLD.height - h, ship.y - h / 2));
    ctx.save();
    ctx.translate(-camX, -camY);

    // Parallax starfield.
    world.stars.forEach((layer, li) => {
      const factor = 0.25 + li * 0.22;
      const ox = camX * factor;
      const oy = camY * factor;
      for (const s of layer) {
        const sx = ((s.x - ox) % WORLD.width + WORLD.width) % WORLD.width;
        const sy = ((s.y - oy) % WORLD.height + WORLD.height) % WORLD.height;
        const tw = 0.55 + 0.45 * Math.sin(time * 1.5 + s.twinkle);
        ctx.fillStyle = `rgba(255,255,255,${(0.5 + li * 0.3) * tw})`;
        ctx.fillRect(sx, sy, s.size, s.size);
      }
    });

    // Scan range, faint, so the player can feel the reach.
    if (screen === SCREEN_PLAY) {
      ctx.strokeStyle = 'rgba(122,217,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, SHIP.scanRange, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawStation(ctx, time);
    for (const site of world.sites) drawPlanet(ctx, site, time);

    // The travelling scan pulse, and its fading echo after the survey lands.
    if (world.pulseEcho) {
      const e = world.pulseEcho;
      const frac = e.t / 1.2;
      ctx.strokeStyle = `rgba(122,217,255,${0.7 * (1 - frac)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.site.x, e.site.y, e.site.radius + 10 + frac * 90, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (world.pulse) {
      const p = world.pulse;
      const pr = (p.t / 0.9) * Math.hypot(p.site.x - ship.x, p.site.y - ship.y);
      ctx.strokeStyle = `rgba(122,217,255,${1 - p.t / 0.9})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, Math.max(4, pr), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(122,217,255,0.8)';
      ctx.beginPath();
      ctx.arc(p.site.x, p.site.y, p.site.radius + 8 + Math.sin(time * 8) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const p of world.particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 1 - p.life / p.maxLife;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    drawShip(ctx, ship, ui.thrusting, time);

    // Mining beam and progress.
    if (world.mining) {
      const m = world.mining;
      ctx.strokeStyle = 'rgba(255,217,74,0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(m.site.x, m.site.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#0a1024';
      ctx.fillRect(m.site.x - 30, m.site.y - m.site.radius - 14, 60, 8);
      ctx.fillStyle = '#ffd94a';
      ctx.fillRect(m.site.x - 30, m.site.y - m.site.radius - 14, 60 * (m.progress / 1.1), 8);
    }
    ctx.restore();

    this.drawHud(world, screen, ui);
    if (screen === SCREEN_TITLE) this.drawTitle(world, ui);
    if (screen === SCREEN_OVER) this.drawSummary(world, ui);
  }

  drawHud(world, screen, ui) {
    const ctx = this.ctx;
    const { w, h } = this;
    if (screen === SCREEN_TITLE) return;
    const ship = world.ship;

    // Top bar: fuel, hold, credits, clock.
    ctx.fillStyle = 'rgba(5,10,20,0.78)';
    ctx.fillRect(0, 0, w, 44);
    ctx.strokeStyle = 'rgba(122,217,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(0, 44.5);
    ctx.lineTo(w, 44.5);
    ctx.stroke();
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#7ad9ff';
    ctx.fillText('FUEL', 14, 23);
    ctx.fillStyle = '#12303f';
    ctx.fillRect(66, 14, 150, 16);
    const fuelFrac = ship.fuel / SHIP.fuelMax;
    ctx.fillStyle = fuelFrac > 0.3 ? '#ffb84a' : '#ff5a4a';
    ctx.fillRect(66, 14, 150 * fuelFrac, 16);
    ctx.fillStyle = '#fff';
    ctx.fillText(`${Math.ceil(ship.fuel)}`, 224, 23);

    ctx.fillStyle = '#ffd94a';
    ctx.fillText(`ORE ${world.ore}/${SHIP.holdMax}`, 280, 23);
    ctx.fillStyle = '#8aff9a';
    ctx.fillText(`CREDITS ${world.credits}`, 440, 23);
    ctx.fillStyle = world.timeLeft < 30 ? '#ff5a4a' : '#dfe9f2';
    ctx.textAlign = 'right';
    ctx.fillText(`T-${formatClock(world.timeLeft)}`, w - 16, 23);
    ctx.textAlign = 'left';

    // Discovery log, right edge.
    const logW = 268;
    const logX = w - logW - 12;
    const logY = 56;
    const rows = world.log.slice(-7);
    const logH = 30 + rows.length * 19;
    ctx.fillStyle = 'rgba(5,10,20,0.72)';
    ctx.fillRect(logX, logY, logW, logH);
    ctx.strokeStyle = 'rgba(122,217,255,0.3)';
    ctx.strokeRect(logX + 0.5, logY + 0.5, logW, logH);
    ctx.fillStyle = '#7ad9ff';
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.fillText('DISCOVERY LOG', logX + 10, logY + 15);
    ctx.font = '12px "Courier New", monospace';
    rows.forEach((entry, i) => {
      ctx.fillStyle = i === rows.length - 1 ? '#ffffff' : '#aebac8';
      const t = formatClock(RUN.clockSeconds - entry.time);
      ctx.fillText(`${t} ${entry.text}`, logX + 10, logY + 36 + i * 19, logW - 20);
    });

    // Minimap, bottom left.
    const mapW = 200;
    const mapH = 136;
    const mapX = 12;
    const mapY = h - mapH - 12;
    ctx.fillStyle = 'rgba(5,10,20,0.72)';
    ctx.fillRect(mapX, mapY, mapW, mapH);
    ctx.strokeStyle = 'rgba(122,217,255,0.3)';
    ctx.strokeRect(mapX + 0.5, mapY + 0.5, mapW, mapH);
    const sx = mapW / WORLD.width;
    const sy = mapH / WORLD.height;
    for (const site of world.sites) {
      ctx.fillStyle = site.scanned ? site.color : 'rgba(160,175,190,0.6)';
      ctx.beginPath();
      ctx.arc(mapX + site.x * sx, mapY + site.y * sy, site.scanned ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8aff9a';
    ctx.fillRect(mapX + STATION.x * sx - 3, mapY + STATION.y * sy - 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mapX + ship.x * sx, mapY + ship.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7ad9ff';
    ctx.font = '10px "Courier New", monospace';
    ctx.fillText('STAR MAP', mapX + 6, mapY + 12);

    // Controls hint, bottom right.
    ctx.fillStyle = 'rgba(223,233,242,0.65)';
    ctx.font = '12px "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('WASD / arrows — thrust · click a planet — scan · hold E — mine · dock at Home Station to bank', w - 14, h - 16);
    ctx.textAlign = 'left';

    // Toasts, centre top.
    ctx.textAlign = 'center';
    world.toasts.forEach((toast, i) => {
      const alpha = toast.t > 2.6 ? (3.2 - toast.t) / 0.6 : 1;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = 'bold 16px "Courier New", monospace';
      ctx.fillStyle = toast.color;
      ctx.fillText(toast.text, w / 2, 78 + i * 26);
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  drawTitle(world, ui) {
    const ctx = this.ctx;
    const { w, h } = this;
    ctx.fillStyle = 'rgba(3,5,12,0.72)';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 52px "Courier New", monospace';
    ctx.fillText('STARFALL', w / 2, h / 2 - 108);
    ctx.fillText('PROSPECTOR', w / 2, h / 2 - 52);
    ctx.fillStyle = '#7ad9ff';
    ctx.font = '17px "Courier New", monospace';
    ctx.fillText('A five-minute survey run across a seeded star map', w / 2, h / 2 - 12);
    ctx.fillStyle = '#dfe9f2';
    ctx.font = '15px "Courier New", monospace';
    const lines = [
      'Scan planets to learn what they hold — click one inside your scan ring.',
      'Mine ore beside a planet (hold E), then dock at Home Station to bank it.',
      'Fuel burns on every thrust and the outer systems are the richest.',
      'Rare finds — an Ancient Beacon, an Alien Relic, a Water Ice Cache — change the run.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, w / 2, h / 2 + 26 + i * 24));
    ctx.fillStyle = Math.floor(ui.time * 1.6) % 2 === 0 ? '#8aff9a' : '#3a7a44';
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', w / 2, h / 2 + 150);
    ctx.fillStyle = '#8a97a8';
    ctx.font = '13px "Courier New", monospace';
    ctx.fillText(`Seed ${world.seed} · 12 sites · WASD / arrows to thrust · E to mine`, w / 2, h / 2 + 182);
    if (ui.best > 0) {
      ctx.fillStyle = '#ffd94a';
      ctx.fillText(`Best expedition so far: ${ui.best} points`, w / 2, h / 2 + 206);
    }
    ctx.textAlign = 'left';
  }

  drawSummary(world, ui) {
    const ctx = this.ctx;
    const { w, h } = this;
    ctx.fillStyle = 'rgba(3,5,12,0.78)';
    ctx.fillRect(0, 0, w, h);
    const boxW = 560;
    const boxH = 330;
    const bx = w / 2 - boxW / 2;
    const by = h / 2 - boxH / 2;
    ctx.fillStyle = '#0a1024';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 1, by + 1, boxW - 2, boxH - 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 30px "Courier New", monospace';
    ctx.fillText('EXPEDITION COMPLETE', w / 2, by + 48);
    ctx.fillStyle = '#dfe9f2';
    ctx.font = '15px "Courier New", monospace';
    ctx.fillText(world.overReason, w / 2, by + 78);
    const rows = [
      ['Credits earned', `${world.credits}`],
      ['Ore banked', `${world.banked} units`],
      ['Sites surveyed', `${world.scannedCount} of ${world.sites.length}`],
      ['Rare finds', `${world.discoveries}`],
      ['SCORE', `${world.score}`],
    ];
    ctx.font = '16px "Courier New", monospace';
    rows.forEach((row, i) => {
      const y = by + 118 + i * 32;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#aebac8';
      ctx.fillText(row[0], w / 2 - 10, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = row[0] === 'SCORE' ? '#ffd94a' : '#ffffff';
      ctx.font = row[0] === 'SCORE' ? 'bold 18px "Courier New", monospace' : '16px "Courier New", monospace';
      ctx.fillText(row[1], w / 2 + 10, y);
      ctx.font = '16px "Courier New", monospace';
    });
    ctx.fillStyle = Math.floor(ui.time * 1.6) % 2 === 0 ? '#8aff9a' : '#3a7a44';
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PRESS R TO FLY AGAIN', w / 2, by + boxH - 22);
    ctx.textAlign = 'left';
  }
}
