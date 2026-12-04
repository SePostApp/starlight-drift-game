// Starlight Drift — everything drawn: the sky, the star, the worlds, the
// ship, and the small cues that tell the pilot what is happening.
//
// The camera sits on the ship: the world is drawn around it. Nothing here
// changes the world; it only reads it, once per frame.
import { CFG } from "./config.js";
import { planetAt } from "./world.js";

// The top-left corner of the view, in world coordinates.
function viewOrigin(world, w, h) {
  return { x: world.ship.x - w / 2, y: world.ship.y - h / 2 };
}

export function render(ctx, world, w, h, now) {
  const cam = viewOrigin(world, w, h);
  ctx.save();
  ctx.fillStyle = "#05070f";
  ctx.fillRect(0, 0, w, h);

  drawSky(ctx, world, cam, w, h, now);
  drawOrbits(ctx, cam);
  drawStar(ctx, cam);
  for (const p of world.planets) drawWorld(ctx, world, p, cam, w, h);
  drawMotes(ctx, world, cam);
  drawShip(ctx, world, cam);
  drawScanRing(ctx, world, cam);
  drawToast(ctx, world, w);
  ctx.restore();
}

function drawSky(ctx, world, cam, w, h, now) {
  for (const st of world.stars) {
    const sx = st.x - cam.x;
    const sy = st.y - cam.y;
    if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
    ctx.globalAlpha = 0.45 + 0.45 * Math.sin(now / 700 + st.phase);
    ctx.fillStyle = st.warm ? "#ffe9b0" : "#cfe0ff";
    ctx.beginPath();
    ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawOrbits(ctx, cam) {
  ctx.strokeStyle = "rgba(127, 178, 255, 0.10)";
  ctx.lineWidth = 1;
  for (const p of CFG.planets) {
    ctx.beginPath();
    ctx.arc(CFG.star.x - cam.x, CFG.star.y - cam.y, p.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStar(ctx, cam) {
  const x = CFG.star.x - cam.x;
  const y = CFG.star.y - cam.y;
  const glow = ctx.createRadialGradient(x, y, 8, x, y, 130);
  glow.addColorStop(0, "rgba(255, 215, 106, 0.55)");
  glow.addColorStop(0.4, "rgba(255, 157, 46, 0.18)");
  glow.addColorStop(1, "rgba(255, 157, 46, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CFG.star.color;
  ctx.beginPath();
  ctx.arc(x, y, CFG.star.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  ctx.arc(x - 10, y - 10, 18, 0, Math.PI * 2);
  ctx.fill();
  caption(ctx, "HALCYON", x, y - CFG.star.radius - 10, "#ffd76a");
}

function drawWorld(ctx, world, p, cam, w, h) {
  // One world, drawn where it is right now. Worlds off the screen are
  // skipped outright: the camera only ever shows a slice of the system,
  // and there is no point painting what the pilot cannot see.
  const pos = planetAt(p, world.time);
  const px = pos.x - cam.x;
  const py = pos.y - cam.y;
  if (px < -120 || px > w + 120 || py < -120 || py > h + 120) return;
  if (p.ring) {
    ctx.strokeStyle = "rgba(226, 193, 63, 0.55)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(px, py, p.radius + 14, (p.radius + 14) * 0.32, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The lit side faces the star: a bright edge fading into the body colour.
  const g = ctx.createRadialGradient(px - p.radius * 0.35, py - p.radius * 0.35, p.radius * 0.15, px, py, p.radius);
  g.addColorStop(0, brighten(p.color));
  g.addColorStop(1, p.color);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(px, py, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Two pale patches, so no world is a flat disc.
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  ctx.arc(px - p.radius * 0.3, py - p.radius * 0.25, p.radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px + p.radius * 0.35, py + p.radius * 0.3, p.radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  if (p.scanned) {
    ctx.strokeStyle = "#5ee6a8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, p.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#5ee6a8";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText("✓", px + p.radius + 9, py - p.radius - 2);
  }
  // A dashed ring when the ship is close enough to scan.
  const d = Math.hypot(world.ship.x - pos.x, world.ship.y - pos.y) - p.radius;
  if (!p.scanned && d < CFG.ship.scanReach + 40) {
    ctx.strokeStyle = "rgba(255, 215, 106, 0.7)";
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, p.radius + CFG.ship.scanReach * 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  caption(ctx, p.name.toUpperCase(), px, py - p.radius - 10, p.scanned ? "#5ee6a8" : "#dfe8ff");
}

function drawMotes(ctx, world, cam) {
  for (const m of world.motes) {
    ctx.globalAlpha = Math.max(0, m.life);
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.arc(m.x - cam.x, m.y - cam.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, world, cam) {
  const s = world.ship;
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.heading + Math.PI / 2);
  if (s.burning) {
    const fl = 14 + Math.random() * 10;
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + fl);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffe08a";
    ctx.beginPath();
    ctx.moveTo(-3.5, 12);
    ctx.lineTo(0, 12 + fl * 0.6);
    ctx.lineTo(3.5, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#e8eefc";
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(11, 12);
  ctx.lineTo(0, 7);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#7fb2ff";
  ctx.beginPath();
  ctx.arc(0, -2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScanRing(ctx, world, cam) {
  if (!world.scan) return;
  const p = world.scan.planet;
  const pos = planetAt(p, world.time);
  const px = pos.x - cam.x;
  const py = pos.y - cam.y;
  const frac = Math.min(1, (world.time - world.scan.startedAt) / world.scan.dur);
  ctx.strokeStyle = "#ffd76a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(px, py, p.radius + 12, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
  caption(ctx, "SCANNING…", px, py + p.radius + 26, "#ffd76a");
}

function drawToast(ctx, world, w) {
  if (!world.toast || world.time - world.toastAt >= 3) return;
  ctx.font = "600 14px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(8, 12, 28, 0.8)";
  const tw = ctx.measureText(world.toast).width + 24;
  ctx.fillRect(w / 2 - tw / 2, 14, tw, 28);
  ctx.fillStyle = "#ffd76a";
  ctx.fillText(world.toast, w / 2, 33);
  ctx.textAlign = "left";
}

function caption(ctx, text, x, y, color) {
  ctx.font = "600 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textAlign = "left";
}

// A hex colour pushed two steps toward white, for the lit edge of a world.
function brighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 70);
  const g = Math.min(255, ((n >> 8) & 255) + 70);
  const b = Math.min(255, (n & 255) + 70);
  return `rgb(${r},${g},${b})`;
}
