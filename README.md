# Emberfall Vale

![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/lkricardo/openworld/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/lkricardo/openworld/reward.svg)

Bounty: [Make the best open world game on make.fun](https://make.fun/bounty/best-open-world-game-20261224-0000)

https://make.fun/bounty/best-open-world-game-20261224-0000

A complete, original open-world adventure that plays offline in a desktop
browser from its own static files. No network requests, no build step.
One vale, eight landmarks, three quests — cross it on foot or on horseback,
in daylight, at dusk, or in passing rain.

## Open the game

Open `game/index.html` in desktop Chrome, or serve the folder:
`node serve.ts` style static hosting works too — any static server pointed
at `game/`.

## The world

Emberfall Vale is a 3400×2500 hand-built vale you cross on foot or on your
horse Ember, following dirt roads between eight named landmarks:

- **Ember Village** — houses, Elder Mira, and the start of the crystal quest
- **Dawnspire Castle** — purple-roofed towers in the north-east
- **Mirror Lake** — a shining lake with a river running through the vale
- **Whisperwood** — a dense pine forest
- **Ember Peak** — a glowing volcano in the south-east
- **Sunken Ruins**, **Starwatch Tower**, and the **River Market**

## Quests and systems

1. **Embers of the Vale** — collect 5 Ember Crystals, return to Elder Mira
2. **Cartographer** — discover all 8 landmarks (minimap fills in as you roam)
3. **Slime Patrol** — defeat 6 wild slimes with your sword swing

Plus: 4 named NPCs with dialogue, a rideable horse (E to mount, Shift to
gallop), an objective route arrow, a live minimap with roads/crystals/
landmarks, a day–dusk–night cycle with stars and moon, passing rain,
health, toasts, discovery popups and a win screen.

## Controls

- **WASD / Arrow keys** — move (touch drag also works)
- **Shift** — sprint / gallop
- **Space / Click** — sword swing
- **E** — talk to NPCs, mount/dismount Ember

## Structure

- `game/index.html` — page shell
- `game/src/world.js` — world definition: landmarks, roads, NPCs, quests, terrain scatter
- `game/src/main.js` — game loop, movement, combat, quests, rendering, HUD, minimap, atmosphere
- `main.ts` — hand-in program: Emberfall-specific completeness checks
  (landmarks, screenshots, page shell), an `emberfall-manifest.json`
  summary, then the dossier; `vendor/makefun-game.ts` is the kit library
- `screenshots/` — real renders of the game (title, castle, lake rain, map)

## License

MIT — see `LICENSE`.
