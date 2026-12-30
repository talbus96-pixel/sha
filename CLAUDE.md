# Notes for Claude

The owner has no coding background: explain step by step in plain words.

## Before every commit
1. If any app file changed (anything under `js/`, `css/`, `icons/`, `sounds/`, or `index.html`,
   `manifest-sha.webmanifest`), run `node tools/bump-version.mjs` once per branch, so installed phones pick up the update.
2. Run `node tests/check.mjs` and fix anything it reports.
3. Never leave `service-worker.js` empty; it is what makes the app work offline (it was once emptied by accident).

## Where things are
There are two versions: the public `index.html`, which must never mention Wim Hof, and the personal `my.html`, made from it by `tools/make-personal.mjs` (never edit it by hand) plus the files in `my/`.
The app is split into `js/app-*.js` plus `js/app.js`, sharing one name space and loading in order: never declare a top-level name twice, and keep start-up calls at the end of `app.js` (details in docs/HOW-IT-WORKS.md, "The app's six files").
See `docs/HOW-IT-WORKS.md`. Every visible text lives in `js/i18n.js` in English, Hebrew and Russian; add all three.
