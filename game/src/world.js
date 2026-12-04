// Starlight Drift — world state: the ship, the worlds, resources, and the log.
import { CONFIG } from "./config.js";
import { makeStars } from "./random.js";

export function createWorld() {
  const planets = CONFIG.planets.map((p, i) => ({
    ...p,
    angle: (i / CONFIG.planets.length) * Math.PI * 2 + 0.35,
    orbitSpeed: 0.02 + (i % 3) * 0.006,
    scanned: false,
    harvested: false,
    x: 0, y: 0,
  }));
  return {
    time: 0,
    stars: makeStars(420, CONFIG.worldRadius + 250),
    planets,
    ship: {
      x: 0, y: 260, vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: CONFIG.ship.startFuel, thrusting: false,
    },
    credits: 0,
    cargo: 0,
    charted: 0,
    log: [],
    scan: null,          // { planet, startedAt } while a scan is running
    particles: [],       // engine exhaust + harvest sparkles
    message: "",
    messageAt: 0,
    won: false,
    over: false,
  };
}

export function log(world, text, kind = "") {
  world.log.push({ text, kind, at: world.time });
  if (world.log.length > 60) world.log.shift();
}

export function planetPos(p, time) {
  const a = p.angle + time * p.orbitSpeed;
  return { x: CONFIG.star.x + Math.cos(a) * p.orbit, y: CONFIG.star.y + Math.sin(a) * p.orbit };
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// Try to start a scan of the nearest unscanned world within range.
// Returns the planet or null.
export function tryScan(world) {
  const s = world.ship;
  let best = null, bestD = Infinity;
  for (const p of world.planets) {
    if (p.scanned) continue;
    const pos = planetPos(p, world.time);
    const d = dist(s.x, s.y, pos.x, pos.y) - p.size;
    if (d < CONFIG.ship.scanRange && d < bestD) { best = p; bestD = d; }
  }
  if (!best) return null;
  if (s.fuel < CONFIG.ship.fuelPerScan) return "nofuel";
  world.scan = { planet: best, startedAt: world.time, dur: CONFIG.scanTimeMs / 1000 };
  return best;
}

// Finish a scan: chart the world, pay the bonus, log it.
export function finishScan(world) {
  const p = world.scan.planet;
  world.scan = null;
  if (p.scanned) return;
  p.scanned = true;
  world.charted += 1;
  world.credits += CONFIG.scanBonus;
  world.ship.fuel = Math.max(0, world.ship.fuel - CONFIG.ship.fuelPerScan);
  log(world, `Charted ${p.name}. ${p.flavor}`, "good");
  log(world, `Survey bonus +${CONFIG.scanBonus} credits.`, "good");
  if (world.charted >= world.planets.length) {
    world.won = true;
    log(world, "All six worlds charted. The map of Halcyon is complete — bring her home, pilot.", "good");
  }
}

// Drift close to a world to harvest its resource (once per world).
export function tryHarvest(world) {
  const s = world.ship;
  for (const p of world.planets) {
    if (p.harvested) continue;
    const pos = planetPos(p, world.time);
    const d = dist(s.x, s.y, pos.x, pos.y) - p.size;
    if (d < CONFIG.ship.collectRange) {
      p.harvested = true;
      world.cargo += p.yield;
      world.credits += p.yield * CONFIG.creditsPerYield;
      log(world, `Harvested ${p.yield} units of ${p.resource} from ${p.name}. +${p.yield} credits.`, "good");
      spawnSparkles(world, pos.x, pos.y, p.color);
      return p;
    }
  }
  return null;
}

export function spawnSparkles(world, x, y, color) {
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 140;
    world.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7 + Math.random() * 0.5, color });
  }
}

export function spawnExhaust(world) {
  const s = world.ship;
  const bx = s.x - Math.cos(s.angle) * 16;
  const by = s.y - Math.sin(s.angle) * 16;
  world.particles.push({
    x: bx, y: by,
    vx: -Math.cos(s.angle) * 90 + (Math.random() - 0.5) * 40,
    vy: -Math.sin(s.angle) * 90 + (Math.random() - 0.5) * 40,
    life: 0.35 + Math.random() * 0.25,
    color: "#ffb347",
  });
}
