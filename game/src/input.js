// Starlight Drift — keyboard and mouse, kept in one small place.
//
// The canvas never reads keys itself. This module owns the listeners and
// hands the game a plain object: which way the pilot is pushing, whether the
// brake is held, and where the mouse is (plus the last click, once).

export function bindInput(canvas) {
  const held = new Set();
  const mouse = { x: 0, y: 0, px: 0, py: 0, pressed: false };

  const ctl = {
    held,
    mouse,
    // A unit vector for the thrust direction, or {x: 0, y: 0} when idle.
    axis() {
      let x = 0;
      let y = 0;
      if (held.has("KeyW") || held.has("ArrowUp")) y -= 1;
      if (held.has("KeyS") || held.has("ArrowDown")) y += 1;
      if (held.has("KeyA") || held.has("ArrowLeft")) x -= 1;
      if (held.has("KeyD") || held.has("ArrowRight")) x += 1;
      const len = Math.hypot(x, y);
      return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    braking() {
      return held.has("Space");
    },
  };

  window.addEventListener("keydown", (ev) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(ev.code)) ev.preventDefault();
    held.add(ev.code);
  });
  window.addEventListener("keyup", (ev) => held.delete(ev.code));
  window.addEventListener("blur", () => held.clear());

  canvas.addEventListener("mousemove", (ev) => {
    const box = canvas.getBoundingClientRect();
    mouse.x = ev.clientX - box.left;
    mouse.y = ev.clientY - box.top;
  });
  canvas.addEventListener("click", (ev) => {
    const box = canvas.getBoundingClientRect();
    mouse.px = ev.clientX - box.left;
    mouse.py = ev.clientY - box.top;
    mouse.pressed = true;
  });

  return ctl;
}
