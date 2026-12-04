// Starlight Drift — the state of the world: the ship, the six worlds, the
// ledger of what has been found, and the ship's log.
//
// Nothing here touches the screen or the keyboard. It only answers the
// questions the game loop asks: where is a world now, can a scan start,
// what happens when one finishes, what does drifting close earn.
import { CFG } from "./config.js";
import { buildStars } from "./random.js";

// A fresh run: the ship parked just below the star, tanks full, chart empty.
export function createWorld() {
  const planets = CFG.planets.map((p, i) => ({
    ...p,
    // Worlds start spread around the star and drift along their orbits.
    angle: (i / CFG.planets.length) * Math.PI * 2 + 0.35,
    speed: 0.02 + (i % 3) * 0.006,
    scanned: false,
    scooped: false,
  }));
  return {
    time: 0,
    stars: buildStars(420, CFG.edge + 250),
    planets,
    ship: {
      x: 0, y: 260, vx: 0, vy: 0,
      heading: -Math.PI / 2,
      fuel: CFG.ship.startFuel,
      burning: false,
    },
    credits: 0,
    cargo: 0,
    charted: 0,
    entries: [],
    scan: null, // { planet, startedAt, dur } while a scan is running
    motes: [], // engine flame and harvest sparks, fading over time
    toast: "",
    toastAt: 0,
    won: false,
    lost: false,
    fuelWarned: false,
  };
}

// Write one line to the ship's log. The panel keeps the last sixty.
export function logMsg(world, text, kind = "") {
  world.entries.push({ text, kind, at: world.time });
  if (world.entries.length > 60) world.entries.shift();
}

// Where a world is right now: its orbit, its starting angle, its speed.
export function planetAt(p, time) {
  const a = p.angle + time * p.speed;
  return { x: CFG.star.x + Math.cos(a) * p.orbit, y: CFG.star.y + Math.sin(a) * p.orbit };
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// The nearest unscanned world inside scanner reach, or null. Starting a
// scan costs fuel; without it the scanner stays dark.
export function startScan(world) {
  const s = world.ship;
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (p.scanned) continue;
    const pos = planetAt(p, world.time);
    const d = distance(s.x, s.y, pos.x, pos.y) - p.radius;
    if (d < CFG.ship.scanReach && d < bestD) {
      best = p;
      bestD = d;
    }
  }
  if (!best) return null;
  if (s.fuel < CFG.ship.fuelScan) return "nofuel";
  world.scan = { planet: best, startedAt: world.time, dur: CFG.scanMs / 1000 };
  return best;
}

// A finished scan charts the world, pays the survey bonus and logs it.
export function completeScan(world) {
  const p = world.scan.planet;
  world.scan = null;
  if (p.scanned) return;
  p.scanned = true;
  world.charted += 1;
  world.credits += CFG.chartPay;
  world.ship.fuel = Math.max(0, world.ship.fuel - CFG.ship.fuelScan);
  logMsg(world, `Charted ${p.name}. ${p.blurb}`, "good");
  logMsg(world, `Survey bonus +${CFG.chartPay} credits.`, "good");
  if (world.charted >= world.planets.length) {
    world.won = true;
    logMsg(world, "All six worlds charted. The map of Halcyon is complete — bring her home, pilot.", "good");
  }
}

// Drift close to a world and its yield comes aboard, once per world.
export function collectIfClose(world) {
  const s = world.ship;
  for (const p of world.planets) {
    if (p.scooped) continue;
    const pos = planetAt(p, world.time);
    const d = distance(s.x, s.y, pos.x, pos.y) - p.radius;
    if (d < CFG.ship.scoopReach) {
      p.scooped = true;
      world.cargo += p.yield;
      world.credits += p.yield * CFG.payPerUnit;
      logMsg(world, `Harvested ${p.yield} units of ${p.resource} from ${p.name}. +${p.yield} credits.`, "good");
      burst(world, pos.x, pos.y, p.color);
      return p;
    }
  }
  return null;
}

// A spray of coloured sparks at a harvest.
export function burst(world, x, y, color) {
  for (let i = 0; i < 26; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 140;
    world.motes.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7 + Math.random() * 0.5, color });
  }
}

// One puff of engine flame behind the ship.
export function puff(world) {
  const s = world.ship;
  const bx = s.x - Math.cos(s.heading) * 16;
  const by = s.y - Math.sin(s.heading) * 16;
  world.motes.push({
    x: bx, y: by,
    vx: -Math.cos(s.heading) * 90 + (Math.random() - 0.5) * 40,
    vy: -Math.sin(s.heading) * 90 + (Math.random() - 0.5) * 40,
    life: 0.35 + Math.random() * 0.25,
    color: "#ffb347",
  });
}
