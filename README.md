# starlight-drift-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/SePostApp/starlight-drift-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/SePostApp/starlight-drift-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlight Drift is a small space exploration game that runs entirely in the browser. You fly the survey ship Alderaan's Wake around the star Halcyon, where six uncharted worlds wait. Burn fuel to reach them, scan each one to put it on the chart, scoop up the resources it holds, and mind the tanks — a ship that runs dry out there does not come home.

Everything is plain HTML, CSS and JavaScript with no libraries and no network calls, so the game plays offline. The header tracks fuel, credits, cargo and how many worlds are charted; the side panel lists the six worlds with their distance from the ship and keeps the ship's log of every discovery.

## How to play

- **WASD or arrow keys** — thrust.
- **Space** — brake.
- **Click a planet** — scan it, once the ship is close enough.
- **Fly close to a world** — its resources come aboard automatically.

## Worlds of Halcyon

Six worlds circle the star, each with something worth bringing home:

- **Vermilion** — rust-red deserts, iron ore, 40 units.
- **Thalassa** — a blue marble of frozen oceans, water ice, 60 units.
- **Aurelia** — ringed and gilded, gold dust, 120 units.
- **Myrrh** — violet storms over crystal fields, crystal shards, 90 units.
- **Cinder** — a grey giant's moon, helium-3, 150 units.
- **Pale** — the far pale world, relic alloy, 200 units.

Charting a world pays a 25-credit survey bonus on top of what its resources
are worth. The further a world orbits, the richer it is — and the more fuel
it costs to reach.

## Tips for pilots

- Fuel is the only real enemy. Thrust in short burns and let the ship drift;
  holding a key down all the way across the system will leave you stranded.
- Space is the brake. Tap it to kill speed before you overshoot a world.
- You do not need to stop to harvest: drifting within range of a world
  scoops its yield automatically. Scanning is the only part that asks you
  to hold still — click the world, then wait for the ring to close.
- The log on the right records every discovery, so you can see at a glance
  which worlds are charted, which are harvested, and how far the rest are.

## What is in this repo

- `main.ts` — the hand-in script: copies `game/` and `screenshots/` into the
  output folder and writes `dossier.json` for the judge.
- `game/index.html` — the page: header stats, canvas, world list, ship's log.
- `game/src/config.js` — the Halcyon system and the ship's tuning numbers.
- `game/src/world.js` — the state: ship, worlds, scanning, harvesting, log.
- `game/src/render.js` — everything drawn, from the starfield to the ship.
- `game/src/main.js` — the game loop, the HUD, and the screenshot states.
- `game/src/input.js` — keyboard and mouse.
- `game/src/random.js` — the seeded generator behind the starfield.
- `screenshots/` — four stills of the game running: title, flight, scan,
  and a late game with three worlds charted.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
