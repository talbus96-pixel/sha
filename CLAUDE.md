# Notes for Claude

The owner has no coding background: explain step by step in plain words.

## Before every commit
1. If any app file changed (anything under `js/`, `css/`, `icons/`, `sounds/`, or `index.html`,
   `manifest-sha.webmanifest`), run `node tools/bump-version.mjs` once per branch, so installed phones pick up the update.
2. Run `node tests/check.mjs` and fix anything it reports.
3. Never leave `service-worker.js` empty; it is what makes the app work offline (it was once emptied by accident).

## Where things are
See `docs/HOW-IT-WORKS.md`. Every visible text lives in `js/i18n.js` in English, Hebrew and Russian; add all three.
