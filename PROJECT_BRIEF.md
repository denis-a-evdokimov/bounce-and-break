# Project brief: Brick breaker

## User and outcome

A player can open the public GitHub Pages site and play with a keyboard or touch.
The most important failure is ball movement before the player serves or after the game pauses.

## Scope

Build one board. Show the controls, lives, points, and game state in words or numbers.
Do not add a backend or accounts. Do not collect, store, or send personal data.

## Rules and states

- **Ready:** Start with the original board, three lives, and zero points. Start with the paddle at the center. The ball stays on the paddle as it moves. Serve to enter **Playing**.
- **Playing:** Move the paddle left or right. Stop it at the sides of the board. The ball bounces off the paddle, bricks, sides, and top. At a top corner, the ball reverses both directions. Remove each brick on contact and add one point for that brick. The last remaining brick is different: it takes two hits.
- **Last brick:** The first hit bounces the ball, earns no point and leaves an X on the brick. The second hit removes the brick and adds one point. One contact counts as one hit. If the ball touches the last two bricks at the same time, both break.
- **Miss:** When the ball fully leaves the bottom, subtract one life. If a life remains, keep the points, remaining bricks and the mark on the last brick. Put the ball back on the paddle and enter **Ready**. Do not serve automatically.
- **Paused:** Pause from **Ready** or **Playing**. Freeze the paddle and ball. Pause also when the player switches tabs. Return to the previous state only when the player selects Resume. Keep the positions, ball direction and speed, points, lives, remaining bricks, and the mark.
- **Won:** When the last brick breaks, add its point, show “Board cleared,” and stop the round.
- **Lost:** When a miss takes the last life, show “No lives left” and stop the round.
- In **Won** and **Lost**, Serve, movement, and Pause do nothing. If a win and miss occur in the same update, the win takes priority.
- **Restart:** From any state, restore the original board without a mark, center the paddle, set three lives and zero points, and enter **Ready**.

## Controls

- **Keyboard:** Left and Right arrows move the paddle. Space serves. P pauses or resumes. R restarts.
- **Touch:** Hold Left or Right to move the paddle. Tap Serve, Pause, Resume, or Restart.
- Show on-screen help for both control methods.

## Technical choices

Use static HTML, CSS, and JavaScript. Use no runtime dependencies.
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
