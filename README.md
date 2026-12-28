# Vajíčka – egg counter

A large, friendly phone app for counting the eggs a small flock lays each day. Slovak and English, works offline.

**App: https://depthark.github.io/egg-counter/**

- One big button per egg, with a carton that fills up
- Charts for 7 days, 30 days, 3 months and a year
- A warning when a configurable number of entries in a row are below usual
- Installable (PWA) with icons and iOS splash screens
- Data stays on the device; backup and restore are in Settings

## How the warning works

*Usual* is the median eggs per hen over up to 14 recorded days before the most recent ones. The warning appears when the last N recorded entries (N = 2–5, set in Settings) are all more than a threshold below usual (default 10 %, adjustable). Skipped days are not counted as zero, and today counts only after 18:00.

## Development

Built with [Astro](https://astro.build), TypeScript, Tailwind CSS and [Heroicons](https://heroicons.com). Needs [bun](https://bun.sh) and Node LTS.

```sh
bun install
bun run dev           # http://localhost:4321/egg-counter/
bun test              # laying logic
bun run build
bun run preview       # then, in another terminal:
bun run test:browser  # full check in Chrome, including offline
bun run assets        # redraw icons and splash screens
```

Every push to `main` is tested, built and published to GitHub Pages.
