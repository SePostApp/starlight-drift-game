// Starlight Drift — the game loop: flying, scanning, scooping, the HUD, the
// log, and the scripted states the screenshots are taken from.
//
// The loop is deliberately plain: read the input, move the ship, settle
// scans and scoops, then draw. The rules live in world.js, the drawing in
// render.js; this file only wires them together and talks to the page.
import { CFG } from "./config.js";
import { createWorld, logMsg, planetAt, distance, completeScan, collectIfClose, puff } from "./world.js";
import { bindInput } from "./input.js";
import { render } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const ctl = bindInput(canvas);
const world = createWorld();
const shot = new URLSearchParams(location.search).get("shot"); // "1".."3" for screenshots

let flying = false;
let last = performance.now();
const dpr = Math.min(2, window.devicePixelRatio || 1);

// The canvas fills the stage; the drawing transform keeps it crisp.
function fitCanvas() {
  const box = document.getElementById("stage").getBoundingClientRect();
  canvas.width = Math.max(320, Math.floor(box.width * dpr));
  canvas.height = Math.max(240, Math.floor(box.height * dpr));
  canvas.style.width = `${box.width}px`;
  canvas.style.height = `${box.height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", fitCanvas);
fitCanvas();

// ---- The page around the canvas ---------------------------------------------
const $ = (id) => document.getElementById(id);
const fuelNum = $("fuel");
const fuelFill = $("fuelbar").firstElementChild;
const creditsNum = $("credits");
const cargoNum = $("cargo");
const chartedNum = $("charted");
const goalLine = $("objective");
const worldsList = $("planets");
const logPane = $("log");
const banner = $("banner");

function syncHud() {
  fuelNum.textContent = Math.round(world.ship.fuel);
  fuelFill.style.width = `${Math.max(0, world.ship.fuel)}%`;
  creditsNum.textContent = world.credits;
  cargoNum.textContent = world.cargo;
  chartedNum.textContent = `${world.charted} / ${world.planets.length}`;
  if (world.won) goalLine.textContent = "Chart complete — fly home, pilot.";
  else if (world.lost) goalLine.textContent = "Out of fuel. The drift claims another ship.";
  else goalLine.textContent = `Objective: chart all ${world.planets.length} worlds`;

  worldsList.innerHTML = world.planets.map((p) => {
    const pos = planetAt(p, world.time);
    const d = Math.round(distance(world.ship.x, world.ship.y, pos.x, pos.y));
    const note = p.scanned ? "charted ✓" : p.scooped ? "harvested" : `${d} px`;
    return `<div class="row${p.scanned ? " done" : ""}"><span><span class="dot" style="background:${p.color}"></span>${p.name}</span><span class="tag">${note}</span></div>`;
  }).join("");
  logPane.innerHTML = world.entries.slice(-30).map((e) => `<p class="${e.kind}">${e.text}</p>`).join("");
  logPane.scrollTop = logPane.scrollHeight;
}

// ---- Scripted states for the screenshots ------------------------------------
// ?shot=1: early flight near the star. ?shot=2: a scan half done. ?shot=3:
// late game, three worlds charted and the log full. These are real renders:
// the game places the ship and the log itself, then draws as usual.
function shotState(n) {
  if (n === "1") {
    world.ship.x = 120;
    world.ship.y = 210;
    world.ship.heading = -0.6;
    world.ship.vx = 40;
    world.ship.vy = -20;
    logMsg(world, "Alderaan's Wake cleared the dock. Halcyon burns ahead.", "sys");
    logMsg(world, "Six worlds on the chart. Fuel is full — spend it wisely.", "sys");
  } else if (n === "2") {
    const p = world.planets[1];
    const pos = planetAt(p, world.time);
    world.ship.x = pos.x - 90;
    world.ship.y = pos.y + 40;
    world.ship.heading = Math.atan2(pos.y - world.ship.y, pos.x - world.ship.x);
    world.scan = { planet: p, startedAt: world.time, dur: CFG.scanMs / 1000 };
    world.time = 0.6; // the scan is part-way through
    logMsg(world, "Approaching Thalassa. Blue, banded, breathing.", "sys");
    logMsg(world, "Scan started — hold position while the array listens.", "");
  } else if (n === "3") {
    world.planets[0].scanned = true;
    world.planets[1].scanned = true;
    world.planets[2].scanned = true;
    world.planets[0].scooped = true;
    world.planets[1].scooped = true;
    world.charted = 3;
    world.credits = 315;
    world.cargo = 100;
    world.ship.fuel = 61;
    const p = world.planets[3];
    const pos = planetAt(p, world.time);
    world.ship.x = pos.x - 140;
    world.ship.y = pos.y - 60;
    world.ship.heading = Math.atan2(pos.y - world.ship.y, pos.x - world.ship.x);
    logMsg(world, "Charted Vermilion. Rust-red deserts. Iron veins glint in the canyons.", "good");
    logMsg(world, "Harvested 40 units of Iron ore from Vermilion. +40 credits.", "good");
    logMsg(world, "Charted Thalassa. A blue marble. Frozen oceans hide liquid seas.", "good");
    logMsg(world, "Harvested 60 units of Water ice from Thalassa. +60 credits.", "good");
    logMsg(world, "Charted Aurelia. Ringed and gilded. Gold dust rides its thin rings.", "good");
    logMsg(world, "Survey bonus +25 credits.", "good");
    logMsg(world, "Myrrh ahead — violet storms on the scope. Three worlds to go.", "");
  }
  syncHud();
}

// ---- Start -------------------------------------------------------------------
function launch() {
  banner.classList.add("hidden");
  flying = true;
  logMsg(world, "Alderaan's Wake cleared the dock. Halcyon burns ahead.", "sys");
  logMsg(world, "Six worlds on the chart. Fuel is full — spend it wisely.", "sys");
  syncHud();
}
$("launch").addEventListener("click", launch);

// ---- One tick ----------------------------------------------------------------
function tick(dt) {
  world.time += dt;
  const s = world.ship;
  if (!flying || world.lost || world.won) {
    ageMotes(dt);
    return;
  }

  // Thrust: the stick gives a direction, the ship accelerates along it.
  const dir = ctl.axis();
  s.burning = false;
  if ((dir.x !== 0 || dir.y !== 0) && s.fuel > 0) {
    s.vx += dir.x * CFG.ship.accel * dt;
    s.vy += dir.y * CFG.ship.accel * dt;
    s.heading = Math.atan2(dir.y, dir.x);
    s.fuel = Math.max(0, s.fuel - CFG.ship.fuelBurn * dt);
    s.burning = true;
    puff(world);
  }
  // Warn once when the tanks run low, while there is still time to act.
  if (s.fuel < 20 && !world.fuelWarned) {
    world.fuelWarned = true;
    logMsg(world, "Fuel low — chart a world or turn for home soon.", "warn");
  }
  if (ctl.braking()) {
    const hold = Math.pow(CFG.ship.brakeHold, dt * 60);
    s.vx *= hold;
    s.vy *= hold;
  }

  // Drag, then the speed limit, then the move itself.
  const drag = Math.pow(1 - CFG.ship.drag, dt * 60);
  s.vx *= drag;
  s.vy *= drag;
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > CFG.ship.topSpeed) {
    s.vx *= CFG.ship.topSpeed / speed;
    s.vy *= CFG.ship.topSpeed / speed;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;

  // The chart ends at the edge: the dark turns the ship back.
  const r = Math.hypot(s.x, s.y);
  if (r > CFG.edge) {
    const k = CFG.edge / r;
    s.x *= k;
    s.y *= k;
    s.vx *= 0.9;
    s.vy *= 0.9;
    if (!world.toast || world.time - world.toastAt > 4) {
      world.toast = "The dark beyond Halcyon is not on the chart — turning back.";
      world.toastAt = world.time;
    }
  }

  // A click scans the nearest unscanned world, if the ship is close enough.
  if (ctl.mouse.pressed) {
    ctl.mouse.pressed = false;
    if (flying && !world.scan) scanFromClick();
  }

  // A scan that has run its time charts the world.
  if (world.scan && world.time - world.scan.startedAt >= world.scan.dur) {
    completeScan(world);
    if (world.won) {
      world.toast = "Chart complete — all six worlds of Halcyon. Bring her home, pilot.";
      world.toastAt = world.time;
    }
  }

  // Scooping happens by drifting close, no button needed.
  collectIfClose(world);

  // Dry tanks and barely moving, far from everything: stranded.
  if (s.fuel <= 0 && speed < 8 && !world.won) {
    world.lost = true;
    logMsg(world, "Fuel exhausted. The ship drifts, cold and quiet.", "warn");
  }

  ageMotes(dt);
  syncHud();
}

function ageMotes(dt) {
  for (let i = world.motes.length - 1; i >= 0; i -= 1) {
    const m = world.motes[i];
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.life -= dt;
    if (m.life <= 0) world.motes.splice(i, 1);
  }
}

// The click lands on the canvas; the world it points at is found from the
// ship's seat, not the cursor — the ship must be near the world to scan it.
function scanFromClick() {
  const box = document.getElementById("stage").getBoundingClientRect();
  const wx = world.ship.x - box.width / 2 + ctl.mouse.px;
  const wy = world.ship.y - box.height / 2 + ctl.mouse.py;
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (p.scanned) continue;
    const pos = planetAt(p, world.time);
    const d = distance(wx, wy, pos.x, pos.y) - p.radius;
    if (d < bestD) {
      best = p;
      bestD = d;
    }
  }
  if (!best) return;
  const pos = planetAt(best, world.time);
  const shipD = distance(world.ship.x, world.ship.y, pos.x, pos.y) - best.radius;
  if (shipD > CFG.ship.scanReach) {
    world.toast = `${best.name} is out of scanner range — fly closer.`;
    world.toastAt = world.time;
    return;
  }
  if (world.ship.fuel < CFG.ship.fuelScan) {
    world.toast = "Not enough fuel to run the scanner.";
    world.toastAt = world.time;
    return;
  }
  world.scan = { planet: best, startedAt: world.time, dur: CFG.scanMs / 1000 };
  world.toast = `Scanning ${best.name}… hold position.`;
  world.toastAt = world.time;
}

// ---- The loop ----------------------------------------------------------------
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tick(dt);
  const box = document.getElementById("stage").getBoundingClientRect();
  render(ctx, world, box.width, box.height, now);
  requestAnimationFrame(frame);
}

// Boot: a screenshot state skips the title banner; otherwise wait for launch.
if (shot) {
  banner.classList.add("hidden");
  flying = true;
  shotState(shot);
} else {
  logMsg(world, "Awaiting launch orders.", "sys");
  syncHud();
}
requestAnimationFrame(frame);
