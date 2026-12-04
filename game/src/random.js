// Starlight Drift — seeded random so the starfield is the same every run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Build a deterministic starfield: {x, y, r, tw} in world coordinates.
export function makeStars(count, radius, seed = 1337) {
  const rnd = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < count; i++) {
    const ang = rnd() * Math.PI * 2;
    const dist = Math.sqrt(rnd()) * radius;
    stars.push({
      x: Math.cos(ang) * dist,
      y: Math.sin(ang) * dist,
      r: 0.6 + rnd() * 1.7,
      tw: rnd() * Math.PI * 2,
      warm: rnd() > 0.7,
    });
  }
  return stars;
}
