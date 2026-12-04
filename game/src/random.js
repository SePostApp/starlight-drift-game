// Starlight Drift — a tiny seeded generator, so every run paints the same sky.
//
// xorshift32: four shifts and an xor, no tables, deterministic from the seed.
// The starfield is built once at boot from it, so the sky never changes
// between runs while the ship, the planets and the log all move.

// One step of xorshift32. `s` is kept in a closure, never shared.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function () {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

// A fixed sky: `count` stars scattered in a disc of `radius` around the
// origin. Each star knows its spot, its size, its twinkle phase and whether
// it burns warm. Same seed, same sky.
export function buildStars(count, radius, seed = 20261204) {
  const rnd = makeRng(seed);
  const sky = [];
  for (let i = 0; i < count; i += 1) {
    const angle = rnd() * Math.PI * 2;
    const dist = Math.sqrt(rnd()) * radius;
    sky.push({
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      r: 0.6 + rnd() * 1.7,
      phase: rnd() * Math.PI * 2,
      warm: rnd() > 0.7,
    });
  }
  return sky;
}
