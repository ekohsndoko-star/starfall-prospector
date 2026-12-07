// Starfall Prospector — the loop that ties the pieces together: input into
// the world, the world onto the canvas, and the sounds behind the events.
// ?seed= picks the star map (default 1). ?shot=start|play|discover|end
// stages a screenshot scene instead of starting at the title.
import { World, EVENT_SCAN, EVENT_DISCOVER, EVENT_DOCK, EVENT_OVER, EVENT_MINE } from './world.js';
import { Renderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { Input } from './input.js';
import { AudioBank } from './audio.js';
import { stageShot } from './shots.js';
import { STEP, WORLD } from './config.js';

const params = new URLSearchParams(window.location.search);
const seed = Math.max(1, parseInt(params.get('seed') || '1', 10) || 1);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = new Renderer(canvas);
const world = new World(seed);
const input = new Input(canvas);
const audio = new AudioBank();

let screen = SCREEN_TITLE;
let best = 0;
let shotMode = false;

function announce(text) {
  if (status) status.textContent = text;
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  renderer.resize(window.innerWidth, window.innerHeight, dpr);
}
window.addEventListener('resize', resize);
resize();

function handleEvents(events) {
  if (events & EVENT_SCAN) audio.scanPing();
  if (events & EVENT_DISCOVER) audio.discover();
  if (events & EVENT_DOCK) audio.dock();
  if (events & EVENT_MINE) audio.mineTick();
  if (events & EVENT_OVER) {
    audio.alarm();
    screen = SCREEN_OVER;
    best = Math.max(best, world.score);
    announce(`Expedition over. ${world.overReason}. Score ${world.score}. Press R to fly again.`);
  }
}

function launch() {
  audio.ensure();
  if (world.phase === 'title') {
    world.phase = 'play';
    screen = SCREEN_PLAY;
    announce('Expedition under way. Scan planets, mine ore, bank it at Home Station.');
  }
}

input.onKey = (key) => {
  audio.ensure();
  if (key === 'enter') launch();
  if (key === 'r' && world.phase === 'over') {
    world.reset();
    screen = SCREEN_TITLE;
    announce('Starfall Prospector. Click or press Enter to launch.');
  }
};
input.onClick = (point) => {
  audio.ensure();
  if (world.phase === 'title') {
    launch();
    return;
  }
  if (world.phase !== 'play') return;
  // The click is in screen pixels; the world is under the camera.
  const rect = canvas.getBoundingClientRect();
  const camX = Math.max(0, Math.min(WORLD.width - rect.width, world.ship.x - rect.width / 2));
  const camY = Math.max(0, Math.min(WORLD.height - rect.height, world.ship.y - rect.height / 2));
  const events = world.scanAt(point.x + camX, point.y + camY);
  handleEvents(events);
};

if (shot) {
  // A staged scene: play the real rules forward, then hold the frame.
  shotMode = true;
  const staged = stageShot(shot, world);
  screen = staged.screen;
  best = staged.best;
  renderer.draw(world, screen, { time: 12.5, thrusting: false, best });
  announce(`Starfall Prospector screenshot scene: ${shot}.`);
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      const thrust = world.phase === 'play' ? input.thrust() : { x: 0, y: 0, mine: false };
      const events = world.step(STEP, thrust);
      handleEvents(events);
      audio.setThrust(world.phase === 'play' && (thrust.x !== 0 || thrust.y !== 0) && world.ship.fuel > 0);
    }
    const thrust = input.thrust();
    renderer.draw(world, screen, {
      time: now / 1000,
      thrusting: world.phase === 'play' && (thrust.x !== 0 || thrust.y !== 0) && world.ship.fuel > 0,
      best,
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// In shot mode the frame is already drawn; keep it painted if the window
// resizes (the headless capture reads the canvas as it stands).
if (shotMode) {
  window.addEventListener('resize', () => renderer.draw(world, screen, { time: 12.5, thrusting: false, best }));
}
