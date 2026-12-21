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

## Coming next

- Phone as a remote (QR-code pairing)
- King/Queen of the Court rotation with a challenger queue and total points tracking
- Practice results log

## For developers

```bash
npm install
npm run dev      # local development
npm test         # rule tests
npm run build    # production build in /dist
```

Built with React, TypeScript and Vite.

## Deployment (Fly.io)

Pushing to the test branch deploys to Fly.io automatically (`.github/workflows/fly-deploy.yml`). The repo needs a `FLY_API_TOKEN` secret. App name and settings live in `fly.toml`. `main` is kept as a save point of the last good version.
