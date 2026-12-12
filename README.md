# Saltglass Descent

[![make.fun competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/feralberry6216-design/saltglass-descent/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/feralberry6216-design/saltglass-descent/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder in the browser: descend nine flooded floors of the
Saltglass tower, build a deck from what the water gives up, read every
enemy's intent, and silence the Drowned Bell before the tide takes the tower.

Entered in the make.fun best roguelike deckbuilder game competition:
https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600

## The game

- **Complete run loop** — title, branching map of rooms (battle / elite /
  shop / rest / event / treasure, boss on floor 9), combat, card-draft
  rewards, victory and defeat screens with run stats. Seeded runs.
- **Combat** — 5-card hand, 3-Energy counter, draw/discard piles with
  counts, click-to-aim targeting, keys 1–9, Enter ends the turn. Enemies
  show honest intents (attack / multi-hit / defend / buff / debuff) with a
  plain-words caption.
- **Depth** — 30 cards (starter/common/uncommon/rare, every one
  upgradeable), combos (Brine → Drown the Bell, Exposed → multi-hits,
  Might → Glass Shards), 13 foes with intent patterns, 2 elites and a
  boss, 8 relics with real hooks, 4 potions, a shop with card removal,
  rest sites (heal or upgrade), 3 choice events, treasure.
- **Statuses** — Brine (burns each turn), Exposed (+50% taken), Weak,
  Frail, Might, Block; Powers (Coral Armour, Thorn Kelp, Stillwater
  Heart, Glass Heart) persist for the fight.
- **Polish** — original inline-SVG creatures and icons, rarity-framed
  cards, floating damage numbers, combat log, descent strip in combat,
  synthesised WebAudio effects and tide drone (M mutes). No network, no
  libraries, static files only.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

## Layout

- `game/index.html`, `game/styles.css` — page and drowned-tower styling
- `game/src/cards.js` — 30 cards, 8 relics, 4 potions, as data
- `game/src/enemies.js` — 13 foes, intent patterns, encounter tables
- `game/src/engine.js` — run state, branching map, every combat rule
- `game/src/render.js` — every screen as HTML
- `game/src/art.js` — original inline-SVG creatures and icons
- `game/src/audio.js` — synthesised WebAudio effects
- `game/src/main.js` — input, flow, floating numbers
- `game/src/shots.js` — screenshot presets posing real game states
- `main.ts` — hand-in: copies `game/` + `screenshots/`, writes the dossier
- `test.mjs` — headless engine simulations (greedy-bot full runs)
- `take-shots.mjs` — takes the four screenshots in headless Chromium

## Verify

```sh
node test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`. `vendor/makefun-game.ts` is the competition
kit's copy, unchanged.
