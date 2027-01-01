# Project brief: Brick breaker

## User and outcome

A player can open the public GitHub Pages site and play with a keyboard or touch.
A sender hides a short note in the brick wall and copies a link. A friend opens the link on a phone, finds the last brick awake, clears the wall, and reads the note. The brick peeks over the note and asks to go on. The friend sends the brick on with a new note. A third player sees the bandage from that trip and reads only the new note.
The most important failures are a note that leaks before the friend reveals it, and a plain game that does not work on a phone. Ball movement before the player serves or after the game pauses is also a failure.

## Scope

Build one game with two boards. Show the controls, lives, points, and game state in words or numbers.
Do not add a backend or accounts. Do not collect, store, or send personal data.
Score links, replays, new art or sound systems, and telemetry are out of scope.

## Boards

- **Ordinary game:** A link without a note, or with an invalid note, opens the 40-brick board (five rows) with `Hide a message`. Nothing suggests that a note exists. Each row has its own color.
- **Gift game:** A link with a valid note opens a board with one row of 8 bricks. Restart restores the same board.
- Colors are only looks. Every brick follows the same rules.

## Rules and states

- **Ready:** Start with the original board, three lives, and zero points. Start with the paddle at the center. The ball stays on the paddle as it moves. Serve to enter **Playing**.
- **Playing:** Move the paddle left or right, or drag it. Stop it at the sides of the board. The ball bounces off the paddle, bricks, sides, and top. At a top corner, the ball reverses both directions. Remove each brick on contact and add one point for that brick. The last remaining brick is different: it takes two hits.
- **Last brick:** When it is the only brick, it has a face and the state line says that it woke up. It never moves and keeps its size. The first hit bounces the ball, earns no point and leaves an X on the brick. The second hit removes the brick and adds one point. One contact counts as one hit. If the ball touches the last two bricks at the same time, both break.
- **Miss:** When the ball fully leaves the bottom, subtract one life. If a life remains, keep the points, remaining bricks and the mark on the last brick. Put the ball back on the paddle and enter **Ready**. Do not serve automatically.
- **Paused:** Pause from **Ready** or **Playing**. Freeze the paddle and ball. Pause also when the player switches tabs. Return to the previous state only when the player selects Resume. Keep the positions, ball direction and speed, points, lives, remaining bricks, and the mark.
- **Won:** When the last brick breaks, add its point, show “Board cleared,” and stop the round.
- **Lost:** When a miss takes the last life, show “No lives left” and stop the round.
- In **Won** and **Lost**, Serve, movement, and Pause do nothing. If a win and miss occur in the same update, the win takes priority.
- **Restart:** From any state, restore the original board without a mark, center the paddle, set three lives and zero points, and enter **Ready**.

## Note cards

- **Teaser** (gift game): A sealed note with `Play` and a quiet `Just read it`. Neither serves the ball. After the player closes it, `Just read it` stays at the top of the page. A brick with earlier trips has a patched seal. The eyes wait for the reveal.
- **Reveal:** A win, or `Just read it`, shows the note as wrapping page text. The brick peeks over the note, says that it is the brick from the wall, and asks to go on. It has one bandage for each earlier trip, up to 3. The brick says how often it has been passed on; 3 means 3 times or more. `Send the brick on` starts an empty draft. A loss shows no note. The loss card offers `Try again` and `Just read it`.
- **Compose** (in a gift game, titled `Send the brick on`): The card shows the brick ready to travel, with a new bandage if it has fewer than 3. At 3 it promises only travel. The brick names the number of the next trip while it is known. Copy does not add a second bandage. After a copy that works, the brick says `Off I go!` and hops once. A field `Your note` with a 48-character count and the warning that anyone with the link can read the note. `Copy link` copies the same page without the current query or fragment. The address bar does not change. The page says that it copied the link only when the copy works. If the clipboard is not available, show a selectable read-only link with copy instructions. A bad draft stays in the field with an inline error. Opening this card pauses a round that is in **Ready** or **Playing**. Closing it does not resume.
- A change of the fragment in the same tab is a new visit: no note, draft, or round from before stays.
- With reduced motion, the face does not blink, and the cards, the brick and the bandage do not move.

## Note rules and privacy

- A new link is `#m2=T:` followed by one `encodeURIComponent` value of at most 576 characters. `T` is the number of earlier trips, 0 to 3. An old `#m1=` link still works and has no earlier trips. The count is a decoration, not proof. The site also escapes `! ' ( ) * . ~ - _`, so its links end in a letter or a digit and a chat app cannot cut the last character off. Reject all other forms. A bad link is an ordinary link.
- The note has 1 to 48 Unicode code points after ASCII spaces are trimmed: letters, marks, numbers, punctuation, symbols, and spaces, with at least one letter, number, punctuation mark, or symbol. Reject line breaks, other whitespace, controls, and format characters. Simple emoji work; some joined emoji do not. The page does not shorten or repair a note.
- The note is only in page memory and in the link. The site does not put it in a query, request, log, cookie, or web storage. Before the reveal, it is not in the page or the accessibility tree. The page shows it as text, never as markup.
- The link, the browser history of the friend, and copies that a person makes are not private storage that the site controls. Anyone with the link can read the note.

## Controls

- **Keyboard:** Left and Right arrows, or A and D, move the paddle. Space serves. P pauses or resumes. R restarts. In a card, keys type text or press the card buttons; Tab moves and Escape closes.
- **Touch:** Drag on the board, or hold Left or Right, to move the paddle. The paddle moves as far as the finger; it does not jump to it. A drag with the mouse works too. Tap Serve, Pause, Resume, or Restart.
- Show on-screen help for both control methods.

## Technical choices

Use static HTML, CSS, and JavaScript. Use no runtime dependencies. Playwright is a test-only dependency.
Keep the game rules separate from drawing so tests can run without drawing.
Run tests and pull request checks in GitHub Actions. Release to GitHub Pages from `main` in a separate workflow that starts only by hand.
No design choice is hard to reverse. No decision record is needed.

## Acceptance scenarios

Run the play checks at **1366 × 650** with a keyboard and **390 × 844** in portrait with touch. Use default zoom.

1. Open the public site while signed out. Check that both control methods have on-screen help. Check that the game uses only static files and does not collect personal data.
2. Start a round. Check for three lives and zero points. Move the paddle both ways to its limits. Serve and check for bounces off the paddle, a brick, each side, and the top. Check that each broken brick disappears and adds one point.
3. Break a brick, then miss. Check that exactly one life is gone, the points and remaining bricks do not change, and the ball waits for Serve. Repeat until zero lives. Check for “No lives left” and no movement.
4. Clear the board. Check that the first hit on the last brick bounces the ball, adds no point and leaves an X that is clear without color. Check that the second hit adds one point, “Board cleared” appears, and movement stops. Restart from each state and check for the original board, three lives, zero points, and a ball that waits for Serve.
5. From **Ready** and **Playing**, pause with the Pause control and by switching tabs. Check that returning to the tab does not resume the game. Select Resume and check that the game continues from the same state.
6. Check that the whole game, help, and controls fit without scrolling or zooming. Measure at least 4.5:1 contrast for essential text. With sound off and colors removed, check that all instructions, controls, counts, and states are still clear.
7. On the ordinary board, write a note with markup-like text and an emoji, and copy the link. Open it as a friend. Check that the note is not in the page before the reveal. Tap Play, clear the row, and check for the face, the X, the point, and the note as literal text. Send the brick on, open the new link, and read it with `Just read it`: only the new note appears, and the brick has one bandage.
8. Lose all lives on a gift board. Check that the note does not appear, that `Try again` restores 8 bricks, and that `Just read it` works.
9. Refuse the clipboard. Check for a selectable link and no success message. Check that the teaser, compose, fallback, loss, and reveal cards fit at 390 × 844 with a 48-character note, and that the field and `Copy link` stay reachable when the phone keyboard is open.
10. Check that no request carries a note and that site storage does not change. Open a clean link and a bad link: both show the ordinary game. Change the fragment in the same tab: nothing from before stays.
