// Starlight Drift — keyboard and mouse input.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    // Mouse position in canvas CSS pixels (converted to world coords by main).
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    up: () => keys.has("KeyW") || keys.has("ArrowUp"),
    down: () => keys.has("KeyS") || keys.has("ArrowDown"),
    left: () => keys.has("KeyA") || keys.has("ArrowLeft"),
    right: () => keys.has("KeyD") || keys.has("ArrowRight"),
    brake: () => keys.has("Space"),
  };
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => keys.clear());
  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - r.left;
    input.mouse.y = e.clientY - r.top;
  });
  canvas.addEventListener("click", (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.clickX = e.clientX - r.left;
    input.mouse.clickY = e.clientY - r.top;
    input.mouse.clicked = true;
  });
  return input;
}
