# Architecture

The game is a static page. It has no backend, no runtime dependencies and no build step.

```mermaid
flowchart LR
  player([Player]) -->|keys, touch| main
  tab([Tab switch]) -->|visibilitychange| main
  subgraph browser [Browser]
    html[index.html and style.css] --> main[src/main.js<br>input and drawing]
    main -->|serve, pause, resume,<br>restart, update| game[src/game.js<br>rules]
    game -->|game state| main
  end
  main --> screen([Canvas and text])
  tests[test/game.test.js] --> game
```

## Modules

| File | Purpose |
|---|---|
| `src/game.js` | The rules. It has no DOM access, so Node tests it directly. |
| `src/main.js` | Reads input, runs the frame loop, draws the board and shows the counts and state. |
| `index.html`, `style.css` | Page structure, help text and layout for portrait and landscape. |

## Public contract of the rules

`createGame()` returns the state. `serve`, `pause`, `resume`, `restart` and `update(game, seconds, { left, right })` change it.

```mermaid
stateDiagram-v2
  [*] --> ready
  ready --> playing: serve
  playing --> ready: miss, lives remain
  playing --> lost: miss, last life
  playing --> won: last brick
  ready --> paused: pause
  playing --> paused: pause
  paused --> ready: resume
  paused --> playing: resume
```

Restart goes from each state to `ready`.

## Data

The state is in memory only: paddle position, ball, bricks, lives, points and status. The page stores and sends no data.

## Checks and release

`.github/workflows/check.yml` runs the tests on each pull request. `.github/workflows/release.yml` starts only by hand, runs only from `main` and publishes the static files to GitHub Pages.
