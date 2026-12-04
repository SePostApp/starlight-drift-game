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

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
