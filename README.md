# starfall-prospector

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ekohsndoko-star/starfall-prospector/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ekohsndoko-star/starfall-prospector/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starfall Prospector is a 2D space exploration game built for make.fun's "Make the best space exploration game" bounty (Dec 2026).

Pilot a survey ship across a procedurally generated star map. Scan planets, mine ore, mind your fuel, and bank your haul at the home station before the expedition clock runs out.

## How to play

You have one five-minute expedition. Thrust with **WASD / arrow keys** — the ship drifts, so every burn costs fuel and every route is a decision. **Click a planet** inside your scan ring to survey it (scan value paid in credits, and the planet's ore is revealed). Fly close and **hold E** to mine ore into your hold (50 max). Fly back and dock at **Home Station** to bank ore as credits and refill your tanks. Three rare finds hide on the map — an Ancient Beacon (+30 fuel), an Alien Relic (+150 credits) and a Water Ice Cache (+20 fuel). The outer systems are the richest, and the farthest from help. The run ends when the clock hits zero or your fuel runs out; the summary shows credits, ore banked, sites surveyed, rare finds and your score. **R** flies again. Add `?seed=N` to the URL for a different star map.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080 in a desktop browser
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=pvs15004&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
