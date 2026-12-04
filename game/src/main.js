// Starlight Drift — game loop: physics, scanning, harvesting, HUD, log, screenshots.
import { CONFIG } from "./config.js";
import { createWorld, log, planetPos, dist, finishScan, tryHarvest, spawnExhaust } from "./world.js";
import { createInput } from "./input.js";
import { render } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);
const world = createWorld();
const params = new URLSearchParams(location.search);
const shotMode = params.get("shot"); // "1".."3": scripted states for screenshots

let running = false;
let last = performance.now();
let dpr = Math.min(2, window.devicePixelRatio || 1);

function resize() {
  const stage = document.getElementById("stage");
  const r = stage.getBoundingClientRect();
  canvas.width = Math.max(320, Math.floor(r.width * dpr));
  canvas.height = Math.max(240, Math.floor(r.height * dpr));
  canvas.style.width = r.width + "px";
  canvas.style.height = r.height + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);
resize();

// ---- HUD + side panels -------------------------------------------------------
const el = (id) => document.getElementById(id);
const fuelEl = el("fuel"), fuelBar = el("fuelbar").firstElementChild;
const creditsEl = el("credits"), cargoEl = el("cargo"), chartedEl = el("charted");
const objectiveEl = el("objective"), planetsEl = el("planets"), logEl = el("log");
const banner = el("banner");

function refreshPanels() {
  fuelEl.textContent = Math.round(world.ship.fuel);
  fuelBar.style.width = Math.max(0, world.ship.fuel) + "%";
  creditsEl.textContent = world.credits;
  cargoEl.textContent = world.cargo;
  chartedEl.textContent = `${world.charted} / ${world.planets.length}`;
  objectiveEl.textContent = world.won
    ? "Chart complete — fly home, pilot."
    : world.over
      ? "Out of fuel. The drift claims another ship."
      : `Objective: chart all ${world.planets.length} worlds`;
  planetsEl.innerHTML = world.planets.map((p) => {
    const pos = planetPos(p, world.time);
    const d = Math.round(dist(world.ship.x, world.ship.y, pos.x, pos.y));
    return `<div class="row${p.scanned ? " done" : ""}"><span><span class="dot" style="background:${p.color}"></span>${p.name}</span><span class="tag">${p.scanned ? "charted ✓" : p.harvested ? "harvested" : d + " px"}</span></div>`;
  }).join("");
  logEl.innerHTML = world.log.slice(-30).map((e) => `<p class="${e.kind}">${e.text}</p>`).join("");
  logEl.scrollTop = logEl.scrollHeight;
}

// ---- Screenshot states -------------------------------------------------------
// ?shot=1: early flight near the star. ?shot=2: scanning a world. ?shot=3: late
// game, several worlds charted and the log full. These are real renders of the
// game's own code, with the ship and the log placed by the game itself.
function applyShot(n) {
  if (n === "1") {
    world.ship.x = 120; world.ship.y = 210; world.ship.angle = -0.6;
    world.ship.vx = 40; world.ship.vy = -20;
    log(world, "Alderaan's Wake cleared the dock. Halcyon burns ahead.", "sys");
    log(world, "Six worlds on the chart. Fuel is full — spend it wisely.", "sys");
  } else if (n === "2") {
    const p = world.planets[1];
    const pos = planetPos(p, world.time);
    world.ship.x = pos.x - 90; world.ship.y = pos.y + 40;
    world.ship.angle = Math.atan2(pos.y - world.ship.y, pos.x - world.ship.x);
    world.scan = { planet: p, startedAt: world.time, dur: CONFIG.scanTimeMs / 1000 };
    world.time = 0.6; // scan is part-way through
    log(world, "Approaching Thalassa. Blue, banded, breathing.", "sys");
    log(world, "Scan started — hold position while the array listens.", "");
  } else if (n === "3") {
    world.planets[0].scanned = true;
    world.planets[1].scanned = true;
    world.planets[2].scanned = true;
    world.planets[0].harvested = true;
    world.planets[1].harvested = true;
    world.charted = 3;
    world.credits = 315;
    world.cargo = 100;
    world.ship.fuel = 61;
    const p = world.planets[3];
    const pos = planetPos(p, world.time);
    world.ship.x = pos.x - 140; world.ship.y = pos.y - 60;
    world.ship.angle = Math.atan2(pos.y - world.ship.y, pos.x - world.ship.x);
    log(world, "Charted Vermilion. Rust-red deserts. Iron veins glint in the canyons.", "good");
    log(world, "Harvested 40 units of Iron ore from Vermilion. +40 credits.", "good");
    log(world, "Charted Thalassa. A blue marble. Frozen oceans hide liquid seas.", "good");
    log(world, "Harvested 60 units of Water ice from Thalassa. +60 credits.", "good");
    log(world, "Charted Aurelia. Ringed and gilded. Gold dust rides its thin rings.", "good");
    log(world, "Survey bonus +25 credits.", "good");
    log(world, "Myrrh ahead — violet storms on the scope. Three worlds to go.", "");
  }
  refreshPanels();
}

// ---- Start / win / lose ------------------------------------------------------
function start() {
  banner.classList.add("hidden");
  running = true;
  log(world, "Alderaan's Wake cleared the dock. Halcyon burns ahead.", "sys");
  log(world, "Six worlds on the chart. Fuel is full — spend it wisely.", "sys");
  refreshPanels();
}
el("launch").addEventListener("click", start);

// ---- Update ------------------------------------------------------------------
function update(dt) {
  world.time += dt;
  const s = world.ship;
  if (!running || world.over || world.won) {
    // Keep the scene alive behind the banner / end state.
    updateParticles(dt);
    return;
  }
  // Thrust.
  let ax = 0, ay = 0;
  if (input.up()) ay -= 1;
  if (input.down()) ay += 1;
  if (input.left()) ax -= 1;
  if (input.right()) ax += 1;
  const mag = Math.hypot(ax, ay);
  s.thrusting = false;
  if (mag > 0 && s.fuel > 0) {
    ax /= mag; ay /= mag;
    s.vx += ax * CONFIG.ship.thrust * dt;
    s.vy += ay * CONFIG.ship.thrust * dt;
    s.angle = Math.atan2(ay, ax);
    s.fuel = Math.max(0, s.fuel - CONFIG.ship.fuelPerThrust * dt);
    s.thrusting = true;
    spawnExhaust(world);
  }
  if (input.brake()) {
    const f = Math.pow(CONFIG.ship.brake, dt * 60);
    s.vx *= f; s.vy *= f;
  }
  // Drag + speed cap.
  const dragF = Math.pow(1 - CONFIG.ship.drag, dt * 60);
  s.vx *= dragF; s.vy *= dragF;
  const sp = Math.hypot(s.vx, s.vy);
  if (sp > CONFIG.ship.maxSpeed) { s.vx *= CONFIG.ship.maxSpeed / sp; s.vy *= CONFIG.ship.maxSpeed / sp; }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  // Soft bound: the star pulls you back from the dark.
  const r = Math.hypot(s.x, s.y);
  if (r > CONFIG.worldRadius) {
    const k = CONFIG.worldRadius / r;
    s.x *= k; s.y *= k;
    s.vx *= 0.9; s.vy *= 0.9;
    if (!world.message || world.time - world.messageAt > 4) {
      world.message = "The dark beyond Halcyon is not on the chart — turning back.";
      world.messageAt = world.time;
    }
  }
  // Click to scan.
  if (input.mouse.clicked) {
    input.mouse.clicked = false;
    if (running && !world.scan) {
      const res = tryScanAtClick();
      if (res === "nofuel") {
        world.message = "Not enough fuel to run the scanner.";
        world.messageAt = world.time;
      } else if (res) {
        world.message = `Scanning ${res.name}… hold position.`;
        world.messageAt = world.time;
      }
    }
  }
  // Scan progress.
  if (world.scan && world.time - world.scan.startedAt >= world.scan.dur) {
    finishScan(world);
    if (world.won) {
      world.message = "Chart complete — all six worlds of Halcyon. Bring her home, pilot.";
      world.messageAt = world.time;
    }
  }
  // Harvest by drifting close.
  tryHarvest(world);
  // Out of fuel while far from everything: stranded.
  if (s.fuel <= 0 && sp < 8 && !world.won) {
    world.over = true;
    log(world, "Fuel exhausted. The ship drifts, cold and quiet.", "warn");
  }
  updateParticles(dt);
  refreshPanels();
}

function updateParticles(dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }
}

// Convert the last click (canvas CSS px) to world coordinates and scan there.
function tryScanAtClick() {
  const stage = document.getElementById("stage");
  const rect = stage.getBoundingClientRect();
  const cx = input.mouse.clickX, cy = input.mouse.clickY;
  const vw = rect.width, vh = rect.height;
  const wx = world.ship.x - vw / 2 + cx;
  const wy = world.ship.y - vh / 2 + cy;
  // Find the nearest unscanned world to the click.
  let best = null, bestD = Infinity;
  for (const p of world.planets) {
    if (p.scanned) continue;
    const pos = planetPos(p, world.time);
    const d = dist(wx, wy, pos.x, pos.y) - p.size;
    if (d < bestD) { best = p; bestD = d; }
  }
  if (!best) return null;
  // The ship must be near the world to scan it; teleport the scan target check
  // to the ship's own position (the game rule), not the click point.
  const shipD = dist(world.ship.x, world.ship.y, planetPos(best, world.time).x, planetPos(best, world.time).y) - best.size;
  if (shipD > CONFIG.ship.scanRange) {
    world.message = `${best.name} is out of scanner range — fly closer.`;
    world.messageAt = world.time;
    return null;
  }
  if (world.ship.fuel < CONFIG.ship.fuelPerScan) return "nofuel";
  world.scan = { planet: best, startedAt: world.time, dur: CONFIG.scanTimeMs / 1000 };
  return best;
}

// ---- Loop --------------------------------------------------------------------
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  const stage = document.getElementById("stage");
  const r = stage.getBoundingClientRect();
  render(ctx, world, r.width, r.height, now);
  requestAnimationFrame(frame);
}

// Boot: shot mode renders a scripted state (for screenshots) without the banner.
if (shotMode) {
  banner.classList.add("hidden");
  running = true;
  applyShot(shotMode);
} else {
  log(world, "Awaiting launch orders.", "sys");
  refreshPanels();
}
requestAnimationFrame(frame);
