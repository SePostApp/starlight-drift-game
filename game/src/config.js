// Starlight Drift — configuration: the Halcyon system, ship tuning, economy.
export const CONFIG = {
  // World: one star system, six worlds on fixed orbits around the star.
  star: { name: "Halcyon", x: 0, y: 0, radius: 46, color: "#ffd76a", glow: "#ff9d2e" },
  planets: [
    { name: "Vermilion",  orbit: 190, size: 20, color: "#e2603f", ring: false, resource: "Iron ore",       yield: 40,  flavor: "Rust-red deserts. Iron veins glint in the canyons." },
    { name: "Thalassa",   orbit: 290, size: 26, color: "#3f8fe2", ring: false, resource: "Water ice",      yield: 60,  flavor: "A blue marble. Frozen oceans hide liquid seas." },
    { name: "Aurelia",    orbit: 400, size: 18, color: "#e2c13f", ring: true,  resource: "Gold dust",      yield: 120, flavor: "Ringed and gilded. Gold dust rides its thin rings." },
    { name: "Myrrh",      orbit: 510, size: 30, color: "#7f5fd0", ring: false, resource: "Crystal shards", yield: 90,  flavor: "Violet storms. Crystals grow like teeth from the ice." },
    { name: "Cinder",     orbit: 640, size: 22, color: "#5a5f6e", ring: false, resource: "Helium-3",       yield: 150, flavor: "A grey giant's moon. Helium-3 hums in its regolith." },
    { name: "Pale",       orbit: 780, size: 16, color: "#bcd6e8", ring: false, resource: "Relic alloy",    yield: 200, flavor: "The far pale world. Something old sleeps in its craters." },
  ],
  // Ship tuning.
  ship: {
    thrust: 260,        // px/s^2
    maxSpeed: 340,      // px/s
    brake: 0.86,        // velocity retained per second while braking
    drag: 0.12,         // gentle drag so the ship settles
    fuelPerThrust: 9,   // fuel per second of thrust
    fuelPerScan: 4,     // fuel spent per scan
    startFuel: 100,
    scanRange: 150,     // px: must be this close to scan a world
    collectRange: 90,   // px: drifting this close harvests the yield
  },
  // Economy.
  creditsPerYield: 1,  // 1 credit per unit of resource harvested
  scanBonus: 25,        // credits for charting a world
  // Camera follows the ship; the world is bigger than the screen.
  worldRadius: 950,
  // Scan: how long a scan takes once started (ms).
  scanTimeMs: 900,
};
