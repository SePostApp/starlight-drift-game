// Starlight Drift — the Halcyon system and the ship's numbers.
//
// One star, six worlds, one survey ship. Everything the other modules need
// to know lives here, so tuning the game means editing this file and no other.
// Planets are listed as plain rows and shaped into objects below, so adding
// a world is one line, not a new object literal.

const PLANET_ROWS = [
  // name,        orbit, size, colour,    ring?, resource,        yield, survey note
  ["Vermilion", 190, 20, "#e2603f", false, "Iron ore", 40, "Rust-red deserts. Iron veins glint in the canyons."],
  ["Thalassa", 290, 26, "#3f8fe2", false, "Water ice", 60, "A blue marble. Frozen oceans hide liquid seas."],
  ["Aurelia", 400, 18, "#e2c13f", true, "Gold dust", 120, "Ringed and gilded. Gold dust rides its thin rings."],
  ["Myrrh", 510, 30, "#7f5fd0", false, "Crystal shards", 90, "Violet storms. Crystals grow like teeth from the ice."],
  ["Cinder", 640, 22, "#5a5f6e", false, "Helium-3", 150, "A grey giant's moon. Helium-3 hums in its regolith."],
  ["Pale", 780, 16, "#bcd6e8", false, "Relic alloy", 200, "The far pale world. Something old sleeps in its craters."],
];

function shapePlanet(row) {
  const [name, orbit, radius, color, ring, resource, yieldUnits, blurb] = row;
  return { name, orbit, radius, color, ring, resource, yield: yieldUnits, blurb };
}

export const CFG = {
  star: { name: "Halcyon", x: 0, y: 0, radius: 46, color: "#ffd76a", glow: "#ff9d2e" },
  planets: PLANET_ROWS.map(shapePlanet),

  // How the ship flies.
  ship: {
    accel: 260, // px per second squared while thrusting
    topSpeed: 340, // px per second
    brakeHold: 0.86, // velocity kept per second while braking
    drag: 0.12, // gentle drag so the ship settles when idle
    fuelBurn: 9, // fuel per second of thrust
    fuelScan: 4, // fuel spent on one scan
    startFuel: 100,
    scanReach: 150, // px: how close the ship must be to scan a world
    scoopReach: 90, // px: drifting this close scoops the world's yield
  },

  // What a discovery is worth.
  payPerUnit: 1, // 1 credit per unit of resource scooped
  chartPay: 25, // credits for charting a world

  // The camera follows the ship; the charted dark is bigger than the screen.
  edge: 950,

  // How long a scan takes once it starts, in milliseconds.
  scanMs: 900,
};
