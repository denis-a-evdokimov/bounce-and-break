# Architecture

The game is a static page. It has no backend, no runtime dependencies and no build step. Playwright is a test-only dependency.

```mermaid
flowchart LR
  player([Player]) -->|keys, touch, drag| main
  tab([Tab switch]) -->|visibilitychange| main
  link([Link fragment<br>#m2=T:... or #m1=...]) -->|location.hash| main
  subgraph browser [Browser]
    html[index.html and style.css] --> main[src/main.js<br>input, cards and drawing]
    main -->|fragment or draft| message[src/message.js<br>note validation and trips]
    message -->|valid note and trips, or none| main
    main -->|createGame, serve, pause, resume,<br>restart, dragPaddle, update| game[src/game.js<br>rules]
    game -->|game state| main
  end
  main --> screen([Canvas and text])
  main -->|note as textContent,<br>only on reveal| screen
  main -->|new link| clipboard([Clipboard])
  tests[test/*.test.js] --> game
  tests --> message
  e2e[e2e/*.spec.js<br>Playwright] -->|served files| html
```

## Modules

| File | Purpose |
|---|---|
| `src/game.js` | The rules and the board setup. It has no DOM access, so Node tests it directly. |
| `src/message.js` | The note boundary: validates a typed note and a link fragment, and counts trips. It has no DOM access. |
| `src/main.js` | Reads keys, buttons and drags, runs the frame loop, draws the board and the face, and shows the cards, brick, counts and state. |
| `index.html`, `style.css` | Page structure, note cards (native `<dialog>`), the drawn brick (SVG template), help text and layout for portrait and landscape. |
| `e2e/` | The public-entry scenario: the published files in a real browser, with emulated touch. |

## Public contract of the note boundary

- `checkNote(text)` returns `{ note }` or `{ error }` with `empty`, `too-long` or `characters`.
- `giftToFragment(note, trips)` returns `#m2=T:` and the encoded note. `trips` is 0 to 3.
- `giftFromFragment(fragment)` returns `{ note, trips }`, or `null` for any other or invalid fragment. An old `#m1=` link has 0 trips.
- `forwardTrips(trips)` returns the trips of the next link: one more, at most 3 (`MAX_TRIPS`).

```mermaid
flowchart LR
  a[Sender<br>writes a note] -->|"#m2=0:note1"| b[Friend<br>reads note1,<br>brick has 0 bandages]
  b -->|"#m2=1:note2"| c[Next friend<br>reads only note2,<br>1 bandage]
```

## Public contract of the rules

`createGame(rows)` returns the state. `rows` defaults to 5; a gift game uses 1. `serve`, `pause`, `resume`, `restart`, `dragPaddle(game, distance)` and `update(game, seconds, { left, right })` change it. `restart` keeps the number of rows. Each brick knows its `row`; `main.js` picks the color. `dragPaddle` moves the paddle by a distance in board units, only in `ready` and `playing`.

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

`src/main.js` owns the note and trips of the opened link and the draft, in page memory. The note enters the page only as `textContent` of the reveal card and leaves it when the card closes. A browser does not send the fragment in a request. A change of the fragment resets the note, draft and round.

The last remaining brick takes two hits. The first hit sets `lastBrickMarked`. `lastBrickContact` is true while the ball touches that brick, so one contact counts as one hit.

## Checks and release

`.github/workflows/check.yml` runs the unit tests and the browser tests on each pull request. `.github/workflows/release.yml` starts only by hand, runs only from `main` and publishes the static files to GitHub Pages.
