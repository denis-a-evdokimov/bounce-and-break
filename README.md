# bounce-and-break
A small brick breaker game for the browser. Play with a keyboard or touch. The controls are on the page. You can also hide a short note in the wall and send the link to a friend.

- Test (Node 24): `npm test`
- Browser tests: `npm ci`, `npx playwright install chromium` (once), then `npm run test:browser`
- Run locally: `npm run serve`, then open <http://localhost:8000>
- Release: run the workflow "Release to GitHub Pages" from `main`. Before the first release, set **Settings > Pages > Source** to **GitHub Actions**.

See [the brief](PROJECT_BRIEF.md) and [the architecture](architecture.md).
