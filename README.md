# Sprite Stack

Chaotic Tetris. Blocks fall at random columns and orientations, several at a time, and you can't steer them. Instead you control a tiny sprite living on the grid: walk, jump one cell, and shoot upward to destroy incoming pieces. If a piece lands on you, you're squished. Clear full rows to score, as in Tetris.

Plain HTML5 canvas and ES modules. No build step and no dependencies. Works on desktop and mobile.

Full rules: [GAME_MECHANICS.md](GAME_MECHANICS.md)

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | ← → / A D | ◀ ▶ buttons |
| Jump (1 cell) | ↑ / W / Space | ▲ button |
| Shoot up (range 3.5 cells, destroys the whole piece) | Z / X / J / K | ✦ button |
| Pause | P / Esc | ❚❚ button |

## Run locally

ES modules need an HTTP server (opening `index.html` from disk won't work):

```bash
npm start          # python3 -m http.server 8080  ->  http://localhost:8080
npm test           # logic tests (Node 20+)
```

## Deploy on GitHub Pages

The workflow in `.github/workflows/pages.yml` runs the tests and publishes the site on every push to `main`.

1. Merge this branch into `main`.
2. In the repository go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. The game appears at `https://<user>.github.io/<repo>/`. All paths are relative, so the sub-path works.

## Project layout

```
index.html            page shell: HUD, canvas, overlay, touch buttons
css/style.css         responsive layout (portrait, landscape, touch vs. desktop)
js/
  config.js           ALL tunable constants (start here to tweak the game)
  main.js             entry point, state machine (menu/playing/paused/over), game loop
  world.js            simulation: sprite, pieces, shooting, line clears, events
  spawner.js          when / where / what falls
  piece.js            a falling piece
  sprite.js           player movement, gravity, jump
  grid.js             settled blocks and row clearing
  shapes.js           tetromino definitions and rotation
  input.js            keyboard + multi-touch buttons -> one input snapshot
  renderer.js         canvas drawing (read-only view of the world)
  effects.js          particles and screen shake, driven by world events
  ui.js               HUD numbers, overlay card, best-score storage
  util.js             seedable RNG, clamp
tests/world.test.mjs  unit tests and a fuzz run of the simulation
```

`world.js` and everything it imports contain no DOM or canvas code, so the whole game logic runs and is tested in Node.

## Tweaking the game

Open `js/config.js`. Examples:

- `attack.rangeCells`: shooting range (3.5 by default)
- `attack.cooldownMs`: how fast you can fire
- `sprite.jumpHeightCells`, `sprite.moveIntervalMs`: movement feel
- `pieces.baseStepMs`, `spawn.baseMaxConcurrent`: difficulty
- `spawn.helpfulChance`: 0 = pieces are purely random, higher = more tidy landings (makes line clears achievable)
- `render.colors`: all colours
