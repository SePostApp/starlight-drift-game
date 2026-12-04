// Starlight Drift — canvas rendering: starfield, star, planets, ship, HUD cues.
import { CONFIG } from "./config.js";
import { planetPos } from "./world.js";

// Camera: the view follows the ship; returns {x, y} world offset of the viewport.
export function cameraFor(world, w, h) {
  const s = world.ship;
  return {
    x: s.x - w / 2,
    y: s.y - h / 2,
  };
}

export function render(ctx, world, w, h, now) {
  const cam = cameraFor(world, w, h);
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#05070f";
  ctx.fillRect(0, 0, w, h);

  // Starfield (parallax: stars sit in world space, so they drift with the camera).
  for (const st of world.stars) {
    const sx = st.x - cam.x, sy = st.y - cam.y;
    if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
    const a = 0.45 + 0.45 * Math.sin(now / 700 + st.tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = st.warm ? "#ffe9b0" : "#cfe0ff";
    ctx.beginPath();
    ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Orbit guides.
  ctx.strokeStyle = "rgba(127, 178, 255, 0.10)";
  ctx.lineWidth = 1;
  for (const p of world.planets) {
    ctx.beginPath();
    ctx.arc(CONFIG.star.x - cam.x, CONFIG.star.y - cam.y, p.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The star Halcyon, with glow.
  const starX = CONFIG.star.x - cam.x, starY = CONFIG.star.y - cam.y;
  const glow = ctx.createRadialGradient(starX, starY, 8, starX, starY, 130);
  glow.addColorStop(0, "rgba(255, 215, 106, 0.55)");
  glow.addColorStop(0.4, "rgba(255, 157, 46, 0.18)");
  glow.addColorStop(1, "rgba(255, 157, 46, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(starX, starY, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CONFIG.star.color;
  ctx.beginPath();
  ctx.arc(starX, starY, CONFIG.star.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  ctx.arc(starX - 10, starY - 10, 18, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, "HALCYON", starX, starY - CONFIG.star.radius - 10, "#ffd76a");

  // Planets.
  for (const p of world.planets) {
    const pos = planetPos(p, world.time);
    const px = pos.x - cam.x, py = pos.y - cam.y;
    if (px < -120 || px > w + 120 || py < -120 || py > h + 120) continue;
    // Ring.
    if (p.ring) {
      ctx.strokeStyle = "rgba(226, 193, 63, 0.55)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(px, py, p.size + 14, (p.size + 14) * 0.32, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Body with a terminator (lit side toward the star).
    const g = ctx.createRadialGradient(px - p.size * 0.35, py - p.size * 0.35, p.size * 0.15, px, py, p.size);
    g.addColorStop(0, lighten(p.color));
    g.addColorStop(1, p.color);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, p.size, 0, Math.PI * 2);
    ctx.fill();
    // Surface speckle.
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.arc(px - p.size * 0.3, py - p.size * 0.25, p.size * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px + p.size * 0.35, py + p.size * 0.3, p.size * 0.16, 0, Math.PI * 2);
    ctx.fill();
    // Charted marker.
    if (p.scanned) {
      ctx.strokeStyle = "#5ee6a8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, p.size + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#5ee6a8";
      ctx.font = "bold 11px sans-serif";
      ctx.fillText("✓", px + p.size + 9, py - p.size - 2);
    }
    // Scan radius hint when the ship is near.
    const d = Math.hypot(world.ship.x - pos.x, world.ship.y - pos.y) - p.size;
    if (!p.scanned && d < CONFIG.ship.scanRange + 40) {
      ctx.strokeStyle = "rgba(255, 215, 106, 0.7)";
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, p.size + CONFIG.ship.scanRange * 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    label(ctx, p.name.toUpperCase(), px, py - p.size - 10, p.scanned ? "#5ee6a8" : "#dfe8ff");
  }

  // Particles (exhaust, harvest sparkles).
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x - cam.x, pt.y - cam.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The ship.
  drawShip(ctx, world, cam, now);

  // Scan progress ring over the ship.
  if (world.scan) {
    const p = world.scan.planet;
    const pos = planetPos(p, world.time);
    const px = pos.x - cam.x, py = pos.y - cam.y;
    const frac = Math.min(1, (world.time - world.scan.startedAt) / world.scan.dur);
    ctx.strokeStyle = "#ffd76a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py, p.size + 12, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    label(ctx, "SCANNING…", px, py + p.size + 26, "#ffd76a");
  }

  // Toast message.
  if (world.message && world.time - world.messageAt < 3) {
    ctx.font = "600 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(8, 12, 28, 0.8)";
    const tw = ctx.measureText(world.message).width + 24;
    ctx.fillRect(w / 2 - tw / 2, 14, tw, 28);
    ctx.fillStyle = "#ffd76a";
    ctx.fillText(world.message, w / 2, 33);
    ctx.textAlign = "left";
  }
  ctx.restore();
}

function drawShip(ctx, world, cam, now) {
  const s = world.ship;
  const x = s.x - cam.x, y = s.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle + Math.PI / 2);
  // Engine flame.
  if (s.thrusting) {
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
  // Hull.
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

function label(ctx, text, x, y, color) {
  ctx.font = "600 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textAlign = "left";
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 70);
  const g = Math.min(255, ((n >> 8) & 255) + 70);
  const b = Math.min(255, (n & 255) + 70);
  return `rgb(${r},${g},${b})`;
}
