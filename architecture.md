# Architecture

The game is a static page. It has no backend, no runtime dependencies and no build step.

```mermaid
flowchart LR
  player([Player]) -->|keys, touch| main
  tab([Tab switch]) -->|visibilitychange| main
  link([Link fragment<br>#m1=...]) -->|location.hash| main
  subgraph browser [Browser]
    html[index.html and style.css] --> main[src/main.js<br>input, cards and drawing]
    main -->|fragment or draft| message[src/message.js<br>note validation]
    message -->|valid note or none| main
    main -->|createGame, serve, pause,<br>resume, restart, update| game[src/game.js<br>rules]
    game -->|game state| main
  end
  main --> screen([Canvas and text])
  main -->|note as textContent,<br>only on reveal| screen
  main -->|new link| clipboard([Clipboard])
  tests[test/*.test.js] --> game
  tests --> message
```

## Modules

| File | Purpose |
|---|---|
| `src/game.js` | The rules and the board setup. It has no DOM access, so Node tests it directly. |
| `src/message.js` | The note boundary: validates a typed note and a link fragment. It has no DOM access. |
| `src/main.js` | Reads input, runs the frame loop, draws the board and the face, and shows the cards, counts and state. |
| `index.html`, `style.css` | Page structure, note cards (native `<dialog>`), help text and layout for portrait and landscape. |

## Public contract of the note boundary

- `checkNote(text)` returns `{ note }` or `{ error }` with `empty`, `too-long` or `characters`.
- `noteToFragment(note)` returns `#m1=` and the encoded note.
- `noteFromFragment(fragment)` returns the note, or `null` for any other or invalid fragment.

## Public contract of the rules

`createGame(rows)` returns the state. `rows` defaults to 5; a gift game uses 1. `serve`, `pause`, `resume`, `restart` and `update(game, seconds, { left, right })` change it. `restart` keeps the number of rows.

```mermaid
stateDiagram-v2
  [*] --> ready
  ready --> playing: serve
  playing --> ready: miss, lives remain
  playing --> lost: miss, last life
  playing --> won: no bricks remain
  ready --> paused: pause
  playing --> paused: pause
  paused --> ready: resume
  paused --> playing: resume
```

Restart goes from each state to `ready`.

## Data

The state is in memory only: paddle position, ball, bricks, rows, lives, points, status and the last-brick mark and contact. The page stores and sends no data.

`src/main.js` owns the note of the opened link and the draft, in page memory. The note enters the page only as `textContent` of the reveal card and leaves it when the card closes. A browser does not send the fragment in a request. A change of the fragment resets the note, draft and round.

The last remaining brick takes two hits. The first hit sets `lastBrickMarked`. `lastBrickContact` is true while the ball touches that brick, so one contact counts as one hit.

## Checks and release

`.github/workflows/check.yml` runs the tests on each pull request. `.github/workflows/release.yml` starts only by hand, runs only from `main` and publishes the static files to GitHub Pages.
