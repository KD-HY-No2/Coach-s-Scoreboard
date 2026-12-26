# Coach's Scoreboard

A fully customizable scoreboard for competitive practice games. It runs in any web browser on phones, tablets and laptops, saves on the device, and keeps the score through a refresh.

## What it does (Phase 1)

- **Tap or click a team to score.** The **−** button (or a right-click) fixes mistakes.
- **Undo** steps back one change at a time.
- **Rename teams on the fly.** Tap the name.
- **Presets:** Volleyball, Basketball, Wipeout, First to 11 and Timed scrimmage are built in. Save your own setups as presets too.
- **Winning rules:** a winning score, win by 2, an optional score cap, and a **game point glow**.
- **Head start (handicap)** points for any team.
- **Quick buttons** like +3, −5 or "Wipeout → 0".
- **Possession / serve indicator.** It can follow the team that scored (volleyball style).
- **Clock:** count down or count up, with a buzzer at zero.
- **Period / set counter.**
- **Three looks:** Modern, Classic LED and Minimal. Pick any team colors.
- **Lock** blocks accidental taps. The screen stays awake.
- **Full keyboard control** for laptops. Press **?** in the app to see the shortcuts.
- **Installable** to a home screen or desktop. Works offline.

## Phase 2

- **Phone remote:** tap the phone icon, scan the QR code, and keep score from your phone. The phone still works while the board is locked. It reconnects by itself after a refresh or a Wi-Fi blip.
- **Queen of the Court:** every team keeps its own score box. Tap the team on court that won the rally, and the line rotates automatically. You can choose "winner moves to the Queen's side" or "loser swaps out", plus an optional "points only on the Queen's side" rule.
- **Results log:** the trophy icon shows games won and a game-by-game list for the day.

## For developers

```bash
npm install
npm run dev          # local development (app)
npm run dev:server   # local server for the phone remote (after npm run build)
npm test         # rule tests
npm run build    # production build in /dist
```

Built with React, TypeScript and Vite. `server/index.js` is a small Node server: it serves the app and passes messages between a scoreboard and its phone remotes. It stores nothing.

## Deployment (Fly.io)

Pushing to the test branch deploys to Fly.io automatically (`.github/workflows/fly-deploy.yml`). The repo needs a `FLY_API_TOKEN` secret. App name and settings live in `fly.toml`. `main` is kept as a save point of the last good version.
