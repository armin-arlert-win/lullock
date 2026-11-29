# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/armin-arlert-win/lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/armin-arlert-win/lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Python](https://img.shields.io/badge/node-22-blue.svg)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A complete, original, playable web app: one slow rotating puzzle
that gradually dims and quiets and ends on a short breathing cue.
No score, no timer, no fail state, no fast action — a calm wind
down for an adult who plays to switch off.

## The session

A night sky opens bright, with a ring of six star-shards and six
faint constellation marks. The player turns the ring slowly — drag
it, or hold the ← → keys (never faster than 40°/s) — and settles
one star at a time into its mark. Each settled star dims the sky a
little and quiets the soft pad underneath. When all six settle, the
ring stills and a breathing cue closes the session: four slow
breaths in and out, then goodnight.

## Play it

```sh
node serve.ts        # game/ on http://localhost:8080
```

Static files only — no build step, no network. Open
`game/index.html` in desktop Chrome and play with keyboard and
mouse. Sound is synthesized live with WebAudio (a low pad and a
bell chime per settled star); it starts on the Begin button.

## Files

- `game/index.html` — the page, canvas and overlays.
- `game/styles.css` — the calm, low-contrast night palette.
- `game/src/main.js` — boot, state machine, loop, dimming, input,
  and the `?shot=` states used for screenshots.
- `game/src/sky.js` — night sky: gradient, twinkling stars, moon.
- `game/src/wheel.js` — the rotating ring: shards, marks, settling.
- `game/src/audio.js` — soft WebAudio pad and settle chimes.
- `game/src/breath.js` — the closing breathing cue.
- `game/src/util.js` — angles, easing, seeded random.
- `screenshots/` — three real renders of the app in a browser:
  `1-start.jpg` (cover, bright opening), `2-dimmed.jpg`
  (four stars settled, dimmed), `3-breath.jpg` (breathing cue).
  Taken with `?shot=start|dimmed|breath&seed=1` (see `shots.json`).
- `main.ts` — the entrypoint: copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json` with the vendored
  `vendor/makefun-game.ts`.
- `serve.ts` — tiny static server for local play.

## License

MIT — see [LICENSE](LICENSE).
