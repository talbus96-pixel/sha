# How the code works

The app is plain HTML, CSS and JavaScript, with no build step and no libraries. Edit a file, refresh the browser, and you see the change.

```
index.html            page structure, icons, the three panels ("sheets")
css/style.css         themes and layout
js/i18n.js            all text: English, Hebrew, Russian     (global: I18n)
js/audio.js           the sound engine                       (global: Sound)
js/programs.js        techniques, step timeline, shapes      (global: Programs)
js/visual.js          draws the two views: shape and wave     (global: Visual)
js/figure.js          the breathing person on a technique's page (global: Figure)
js/reminders.js       calendar reminders (Google link, .ics)  (global: Reminders)
js/stats.js           practice history and the Breath journal page  (global: Stats)
js/research.js        the Learn page: articles and their sources (global: Research)
js/survey.js          the short questionnaire                 (global: Survey)
js/tour.js            the short tour of the main screen       (global: Tour)
js/quotes.js          the wisdom quotes, picked at random       (global: Quotes)
js/notice.js          the "Notice your surroundings" exercise  (global: Notice)
js/notes.js           the notebook, and pages to burn        (global: Notes)
js/dialogs.js         keyboard / screen-reader focus for pop-up windows  (global: Dialogs)
js/app-settings.js    the app, part 1: settings, constants, helpers   ┐
js/app-session.js     part 2: session clock, drawing, vibration, calm mode │ the app itself: six files that
js/app-sheets.js      part 3: panels, menu folds, mute, keys            │ share their names and load
js/app-breathing.js   part 4: techniques, Custom, My practices       │ in this order
js/app-menu.js        part 5: sounds, look, options, language, reminders │ (see "The app's six files")
js/app.js             part 6: welcome, Notice, survey offer, start-up   ┘
my.html, my/          the personal version: what it adds (see "Two versions from the same files")
sounds/*.mp3          ambient recordings (MP3, 96 kbps, loudness-matched)
service-worker.js     offline cache
manifest-sha.webmanifest  home-screen install info (name, icons, the app's fixed id)
```

## css/style.css
- **Themes** are sets of colour variables at the top (`day` is the default, plus `sunrise`, `meadow`, `lavender`, `lagoon`, `night`, `dusk`, `forest`). Any CSS colour format works (the drawing code reads them through the browser to add see-through versions). `app-menu.js` sets `data-theme` on `<body>`. To add a theme, copy one of these blocks and add a matching entry to `THEMES` in `app-settings.js`. A dark one also needs `color-scheme: dark` in its block and its name in `DARK_THEMES` (`app-menu.js`); `tests/check.mjs` compares the two.
- **No flash of light**: a few lines right after `<body>` in `index.html` put the saved look on (or the phone's, when "Match the phone's dark mode" is on) before anything is drawn. If the rules in `applyTheme()` / `followPhone()` change, change them there too.
- **Dot color** is independent of the theme: `settings.ballColor` is `null` (use the theme's own `--ball`) or a hex from a curated list (`BALL_COLORS` in `app-menu.js`). `applyTheme()` sets or clears a `--ball` override directly on `<body>`'s inline style, which wins over the theme's own value.
- The layout is built for phones first. `@media (min-width: 700px)` turns the bottom sheets into centred dialogs on larger screens, and `@media (max-height: 520px)` puts the visual and the controls side by side when a phone is held sideways.
- `body.zen` hides everything marked `.fade-ui` (calm mode). `body.running` is set while a session runs. `#session-meta` (the time-left line) carries `.fade-ui` only when `settings.zenShowTime` is off, so it can be excluded on its own (`applyZenShowTime()` in `app-menu.js`).

## js/i18n.js (`I18n`)
- Every piece of text lives in `STRINGS.en`, `STRINGS.he` and `STRINGS.ru`. If a key is missing in a language, the English text is shown. Russian plurals (1 вдох, 2 вдоха, 5 вдохов) use `ruPlural()`. `detect()` picks the first of the phone's preferred languages that the app knows.
- In the page, `data-i18n="key"` sets an element's text, `data-i18n-html` is for text containing a link, and `data-i18n-aria` sets a button's spoken label. In code, `I18n.t('timeLeft', { t: '4:53' })` fills in `{t}`. Some entries are small functions, for plurals (`breathCount`).
- `setLanguage(code)` switches the text and sets `dir="rtl"` for Hebrew. The CSS uses start/end spacing (`padding-inline`, `margin-inline-start`), so most of the layout mirrors by itself. The `[dir="rtl"]` rules at the end of `style.css` handle the rest: arrows, switches and slider fill.
- **To add a language:** copy the `en` block under a new code (e.g. `fr`), translate it, add it to `LANGUAGES` (with its name in its own script), and teach `detect()` its code. The picker in the menu's corner and the globe button's panel (`#sheet-lang`; both filled by `renderLanguagePicker()` in `app-menu.js`) list it automatically.

## js/programs.js (`Programs`)
- A breathing program is a list of **steps**. Each step has:
  - a `kind`: `in`, `pause` (the short, silent stop between cyclic sighing's two breaths in: no cue, no vibration, the tone dips, and the dot stands still), `top` (the extra sip of air in cyclic sighing), `holdIn` (hold with full lungs), `out` or `holdOut` (hold with empty lungs)
  - `secs`: how long it lasts
  - `from` / `to`: the lung level it moves between (0 = empty, 1 = full)
  - a `label`, the text shown on screen
- `TECHNIQUES` holds each technique's controls. Their texts are in `i18n.js` (`sigh.intro`, `box.steps`…) and are read with `Programs.text(id, field)`. A step's `label` is a translation key, looked up when it's shown. Cyclic sighing uses fixed paces (`SIGH_PACES`), which keep the breath out twice as long as the breaths in. Their settings are stored as `settings.sigh`, `settings.box` and so on. `QUICK_PATTERNS` are the quick picks on the Custom tab.
- `build(settings)` turns the chosen technique into a program:
  - `{ cycle }`: steps that repeat until the session time runs out
  - `{ cycle, rounds }`: the same, but it ends by itself after that many rounds (4-7-8). `roundsOf(id, params)` says how many rounds a practice has, or `null` when it goes by minutes; `hasFixedEnd()` in `app-settings.js` says it for the running program. `WINDDOWN_ROUNDS` keeps 4-7-8 between 2 and 6 rounds, as in the sources of its Learn article, and `tests/check.mjs` checks it.
  - `{ list, rounds }`: a fixed list with an end (only Wim Hof, in `my/technique.js`). Wim Hof's breath hold has `secs: Infinity` and `open: true`. It lasts until the person taps the breathing area or the "Out of air? Tap to breathe in" button, which calls `endOpenHold()` and `timeline.close()`. While it waits, `openHoldProgress()` glides the dot back and forth along the hold edge (`HOLD_SWEEP`) and `drawShape` adds a spreading ring (`pulse`); in the wave view `waveLevel()` replaces the flat line with low swells and previews the breath in that follows. `holdSpan` and `dotBlend` keep the picture continuous at the moment of the tap.
- `timeline(program)` lays the steps out in time:
  - `stepAt(t)`: the step running at time t (`null` once a fixed program has ended)
  - `progress(step, t)`: how far through that step, with a smooth ease for breaths
  - `levelAt(t)`: the lung level, which is what the wave view draws
- `buildShape(steps)` makes the shape for one cycle. The dot goes **up while breathing in, down while breathing out, and sideways while holding**. Holds with full lungs go right, holds with empty lungs go left, and the breath out moves sideways by whatever amount closes the shape. A hold's width is its length divided by the breath-in length, so equal steps give a square. Cycles with no holds become a `loop`, split into arcs in proportion to each step's length.

## js/visual.js (`Visual`)
- `drawShape(ctx, box, shape, activeEdge, dot, trail)` draws the shape and the dot with a soft fading trail. `shapePoint(step, progress, box)` gives the dot's position.
- `drawWave(ctx, box, levelAt, t, windowSecs)` draws the scrolling curve. The dot stays 30% from the left, so the part to its right shows what's coming.
- `drawGlow(ctx, box, level, strength)` is the soft light behind the shape and wave views (`settings.glow`). `drawRhythm(ctx, box, levelAt, secs)` draws the small line in the technique list.
- Colours come from the theme's CSS variables (`--accent`, `--hold`, `--ball`…). `readColors()` refreshes them after a theme change.

## js/figure.js (`Figure`)
- `Figure.show(canvas, caption, settings, id)` starts the breathing person on a technique's page; `Figure.update(settings, id)` follows a new pace without starting over. It draws in a 200 × 160 design space (`bodyPath(c, b)` pushes the chest a little and the belly a lot; `bellyLine()` is the coloured front of the belly) and flips itself for Hebrew. The loop stops by itself once the page is hidden, and with "reduce motion" it shows one still picture.
- `figureProgram()` adds a 0.7-second stop (`turn`) between breathing in and out, in the picture only, so the change of direction is clear.
- `demoProgram(settings, id)` is the technique's own steps, or the short version a technique brings (`demo`; Wim Hof shows 5 quick breaths and a 5-second hold). The technique list's rhythm lines use it too.

- It sits in a `<details>` (`#tech-figure-box`) that is closed each time a technique's page opens; opening it calls `Figure.show()`.

## Two versions from the same files
- **Public** = `index.html`. It has no trace of the Wim Hof method (`tests/check.mjs` checks this). **Personal** = `my.html`: the same page plus the files in `my/`. A separate git branch was considered and rejected: every change would have to be made twice.
- **`my.html` is made, not written:** `tools/make-personal.mjs` copies `index.html` and adds the `my/` files (`tools/bump-version.mjs` runs it too). `tests/check.mjs` fails if it is out of date. `manifest-my.webmanifest` lets it be installed next to the public one.
- **The files, in loading order:** `my/texts.js` (texts, joined with `I18n.add`), `my/access.js` (invitations), `my/technique.js` (the technique and its article, joined with `Programs.add` and `Research.add`), `my/page.js` (pieces of the page, put in before the app starts), and, after `app.js`, `my/my.js` (the safety question, the "Out tone" button, the invitations section, the notebook's topics). Styles: `my/my.css`.
- **Where the public code leaves room for them:** `T[id].gate` (who sees a technique and what is asked first; see `gateOf` in `app-breathing.js`), `T[id].settings` (its first settings), `T[id].build`, `rounds` and `demo`, a program's `idleText`, `readyText` and `minutes`, `Notes.useTopics()`, and two events: `sha:chip` (the chosen exercise is shown again) and `sha:menu` (the menu is filled).
- **Shared on the phone:** both versions use the same `localStorage`. So the public one keeps settings and practices it doesn't know, without showing them, and calls an exercise it doesn't have "Another exercise" in the journal.
- **Offline:** `MY_FILES` in `service-worker.js` are kept only on phones that have opened `my.html` (it sends `keep-my`), and are then renewed with every version.

## my/access.js (`Access`): who can see Wim Hof in the personal version
- The technique's `gate.allowed()` is `Access.unlocked`; `techAllowed(id)` in `app-breathing.js` uses it for the technique list, My practices and Learn.
- An invitation is the approved email address signed with the owner's private key (ECDSA P-256, built into the browser). The app holds only the public key (`PUBLIC`), so it can check invitations but not make them. `#invite=<signature>` doesn't contain the address: the person types it, and `redeem()` checks that the two match. `#owner=<private key>` turns on the "Approve someone" part of the menu. What a phone keeps is in `localStorage` (`sha.access.v1`) and is checked again at every start (`init()`).
- **Never commit the private key** (`tests/check.mjs` looks for it). If the owner's link leaks or is lost, make a new pair and replace `PUBLIC`; all earlier invitations then stop working and must be sent again.
- **Taking an approval back:** run `await Access.revokedId('their@email')` in the browser's console and add the result to `REVOKED`. Only that scrambled form goes into the public code, not the address.
- This controls what the app shows. It isn't secrecy: the code and its history are public.

## Only documented breaths
The owner's rule: the app only includes breaths that exist in popular or scientific literature; never invent one. An earlier technique, `rising`, was invented here and has been removed (only its name stays in `i18n.js`, for old journal entries).
- `wake` (long breath in, short breath out, 2:1): yoga's "brahmana" breathing. The long-in, short-out rhythm was tested by Van Diest et al. 2014 (doi 10.1007/s10484-014-9253-x) and Telles et al. 2023 (doi 10.4103/ijoy.ijoy_53_23); neither showed that it energises more than other breathing, so the app only says that yoga considers it energising; don't claim more. `tests/check.mjs` keeps it gentle: no holds, at most 10 breaths a minute, never completely full lungs (`peak`).
- `nostril` (alternate nostril breathing, nadi shodhana), the version without holds. Review: Nam et al. 2024 (doi 10.1159/000539707). The nostril is in each step's `label`; `airNote` replaces the "through your nose" words with which nostril to close.

## Nose or mouth (`step.air`)
- `AIRWAYS` in `programs.js` says, per technique and step kind, whether to breathe through the nose or the mouth, only where that technique's own `steps` text says so. `build()` copies it onto each step as `step.air`.
- `updateAirway(step)` in `app-session.js` shows the small face and "through your nose / mouth" under the countdown (`settings.airHint`). It only touches the page when the step changes, so the air animation (CSS, in `style.css`) isn't restarted every frame. `visualBox()` leaves 18 pixels more at the top when the technique has these hints.

## The app's six files
The app used to be one long `js/app.js`. It is now six files, each about one area, that **load in order** (see the `<script>` tags at the end of `index.html`) and share their names with each other: there is no wrapper around them, so a function in `app-menu.js` can call one in `app-session.js` directly. Two rules follow, and `node tests/check.mjs` checks both:
- A name declared at the top of one file (`const`, `let`, `function`) must not be declared again in another, or the browser refuses to run the later file.
- Don't use a name the browser already has for itself (`stop`, `close`, `name`, `top`…). That is why the session's stop function is called `stopSession()`.
- Code that **runs immediately** when a file loads (not inside a function or a button's click) can only use things from that file or earlier ones. Calls inside functions and click handlers can use anything, because by then every file has loaded. Start-up calls go at the end of `app.js`.

| File | What's in it |
|---|---|
| `app-settings.js` | `DEFAULTS`, loading/saving `settings`, constants (`THEMES`, `AMBIENTS`, `LENGTHS`, `ZEN_DELAY`…), the `$`/`t` helpers, the main screen's elements. |
| `app-session.js` | `program`, `session`, `start()` / `pause()` / `resume()` / `stopSession()`, `tick()`, `render()` and the wave/shape helpers, vibration, the screen wake lock, calm mode. |
| `app-sheets.js` | `openSheet()` / `closeSheet()`, the menu's folds and summaries, the ambience gate, mute, swipe-to-close and keyboard shortcuts. |
| `app-breathing.js` | The Breathing panel: technique list and page, Custom, My practices. |
| `app-menu.js` | The menu sections: sounds, look (themes, dark mode, dot color), options, language picker, reminders, sharing (`shareText()`), opening the questionnaire. |
| `app.js` | The first-visit welcome, "Notice your surroundings", offering the questionnaire (`offerSurvey()`), start-up, offline support and updates. |

| Piece | What it does |
|---|---|
| `settings` / `DEFAULTS` | Everything the user chooses. Saved to `localStorage` under `breathe.settings.v2`. |
| `program`, `line` | The current program and its timeline. `rebuildProgram()` is called when the technique or pattern changes. |
| `session` | `state` is `idle`, `prepare` (get-ready countdown), `running` or `paused`. `time` counts breathing time, `clock` is the position on the timeline, and `holds` collects Wim Hof hold times. |
| `tick()` | Runs every screen frame. It moves the clock, finds the current step, and when the step changes plays its cue (`onStepStart`). When the time limit is reached, it ends after the next full breath out. |
| `render()` | Draws the shape or the wave for the current moment. |
| Menu (`#sheet-settings`) | One sheet of folding sections (`.fold`, `data-fold="sounds"`…). `openFold(key)` opens one and closes the rest, and `updateSummaries()` writes the current choice on each heading. `openSheet('sheet-settings', 'length')` opens the menu with a section already open. |
| Sounds button | The speaker button in the top bar no longer toggles mute directly — it opens `#sheet-sounds`, a small panel that grows out of the button: `anchorPanel()` puts the panel's tab exactly over the button, and `placeSounds()` moves the one set of controls (`#sounds-controls`) between this panel and the menu's Sounds fold. Its icon still reflects `settings.muted` for an at-a-glance status. Mute itself is a prominent switch at the top of the controls (`#opt-mute-all` → `settings.muted` → `Sound.setMuted()`). |
| Breathing sheet | The Techniques tab is a list leading to a detail page (`showTechnique`, controls built by `renderTechControls`). The Custom tab is the steppers plus a live shape preview (`renderCustom`, `drawPreview`). |
| Updates | The page looks for a new version when it comes back on screen and every hour (`registration.update()`), and reloads once when one takes over, only while idle (`reloadIfIdle`). |
| Theme and view | `settings.theme`; the moon/sun button in the top bar switches between the last light and the last dark theme (`lastLight`, `lastDark`). The two small buttons under the visual set `settings.visual` (`VISUALS`: shape, wave; anything else, such as the removed sunset and bloom, falls back to shape on load). |
| Wim Hof safety check (`#safety`, in `my/`) | `enterTechnique()` finds the technique's `gate`, which asks the safety question until it has been answered "none apply" `SAFETY_ASKS` (3) times. "One applies" sets `settings.wimhofCheck.blocked`, which greys the row out; tapping it shows an "ask me again" link (`askSafety()`). Closing without answering doesn't count. |
| Wake lock, vibration, calm mode | As the names say. Switching apps pauses the session, because a web page can't keep accurate time in the background. |

## Which note means what
Each ringing instrument has a small table of notes (`BOWL_NOTES`, `CHIME_NOTES`, and `notes` inside `PLUCKED` in `audio.js`) and every one follows the same rule: **out < hold < in < top**. The breath out is the lowest of the three, the hold is a soft, short note that sits *between* the breath out and the breath in, the breath in is higher, and the extra sip of cyclic sighing (`top`) is higher still. `retain` (Wim Hof's hold on empty lungs) is the deepest note. The hold is the same note whether the lungs are full or empty. An instrument's notes all come from one family of notes that sound good together (for example D, A, B and G for the bowl), so they never clash while one is still ringing under the next. If you change a note, keep the rule.

## Ring length
The ringing instruments (Bowl, Chime, Kalimba, Marimba, Harp) have a **Ring length** setting in the Sounds menu (`settings.ring`, hidden for Tone and Off). Two ways to sound, all in `audio.js`:
- **Natural** (`natural`, the default): one note when a step starts, with its own long ring and the hall reverb. Exactly as the app always sounded.
- **Fits the breath** (`breath`): each note lasts as long as its step. `bowl()`, `chime()` and `pluck()` take a `fit` (the step's seconds) and stretch their ring so the note reaches silence at 1.4 × the step; a short release (`noteDest()`) finishes exactly as the step ends, and `wetGate` fades the reverb out at the same moment (`gateForStep()`), so no tail runs into the next step. Stretched notes are made quieter (`FIT`), because they hold their energy longer.
- `Sound.setLowExhale(on)` turns Wim Hof's breath-out note (`lowTick()`, A3, two octaves under the breath-in tick, sent for `powerOut`) on or off; it is the `settings.wimhofExhale` switch, the "Out tone" button on the main screen.
- `Sound.cue(kind, secs)` takes the step length. Steps with no known length (Wim Hof's open hold) and the quick power breaths always sound naturally.
- Three earlier ideas were tried and removed because they didn't work: a gliding "alarm-like" tone, a noise "wave", and a held "swell" (loudness following the breath).

**Vibration:** the existing "Vibrate on each phase" is one tap per step. The extra switch "Pulse through the whole breath" (`settings.vibrateFollow`, shown only when vibration is on and supported) sends one pulse per second: breathing in = single pulses that get longer, breathing out = double pulses that get shorter, holds = still. `breathPulses(step)` in `app-session.js` builds the pattern; pausing or stopping calls `navigator.vibrate(0)`. Browsers on iPhone don't support vibration at all.

## Ambience, independent of any breathing session
Toggling a sound on in the Sounds menu (`settings.ambient`) only adds it to your mix — it doesn't start playing by itself. The mix actually plays when either of two things is true: a breathing session is prepping or running (same as always), or `settings.ambientPlaying` ("Keep playing in the background") is on. `syncAmbientGate()` in `app-sheets.js` checks both and opens or closes the master ambient gate accordingly; it's called from `afterResume()`, `pause()`, `stopSession()`, and the "Keep playing in the background" toggle. Opening the Sounds fold temporarily forces the gate open too, so you can hear your mix while you build it (`openFold()`), and that's undone when you leave it (`closeSheet()`).

## js/reminders.js (`Reminders`)
- Web pages can't schedule their own notifications while closed, so reminders become **repeating calendar events**.
- `googleLink(time, days, minutes)` builds a Google Calendar "new event" link that repeats daily or on weekdays. `icsFile()` / `downloadIcs()` build one standard calendar file (.ics) holding every time, each with an alert at the start.
- Times are written without a time zone ("floating"), so 9:00 means 9:00 wherever the phone is. The event links back to the app (the public site address when the page isn't hosted there).
- Settings live in `settings.reminders` (`times`, `days`). The sheet is built in `renderReminders()` in `app-menu.js`.

## js/stats.js (`Stats`)
- Each finished session (completed, or stopped after at least 30 seconds) is added to a log in `localStorage` (`breathe.history.v1`): time, technique, breaths, Wim Hof holds. Nothing leaves the phone. A session that's abandoned mid-way (the app is closed, not just backgrounded) is still logged the same way, via a `pagehide` listener in `app-session.js` — best effort, since no web page can catch every way a tab can die.
- Every time shown on this page is exact (`fmtTime`, m:ss), never rounded to the nearest minute.
- Each session's actual start time is captured in `app-session.js` (`session.startedAt`, set once in `start()`) and saved as `entry.start`, kept apart from `at` (when it was logged) and `secs` (how long it lasted). The **Recent sessions** list shows the last 15, each row split into a day + clock-time line (when) above a muted technique + pace/pattern line, with the duration on the right — so "when" and "how long" can't be confused. Older entries saved before `start` existed fall back to an estimate (`at - secs`) for display only; nothing is rewritten.
- `fixMissingDetail()` runs once per phone: an earlier bug dropped every entry's `detail` field. It fills in the two cases we could state with confidence from the owner (Box at 5 s; the old Custom-built Coherent pattern, now reclassified as `coherent` at 5.5 s) and leaves everything else alone, guarded by a one-time flag (`breathe.history.detailFixed.v1`).
- `render(root)` draws the Breath journal page: a headline for this week, a 5-week calendar where practised days glow (3 shades by minutes), totals, and time per technique. Missed days are never marked. Each technique's row also shows how it was last set up (box: seconds per side; cyclic sighing / Wim Hof / coherent / wind-down: their usual summary; custom: the quick-pattern name or the stage lengths), taken from the most recent session of that kind.

## js/research.js (`Research`)
- The Learn page works like a tiny encyclopedia: `ARTICLES` holds questions (`q`), surprising stories (`story`) and one article per technique (`tech`, same id as the technique), in three languages. The format is in the file's header comment. `[[id]]` links to a technique's article by its current name, `[[id|words]]` to any other article.
- `openLearn(id, fromTech)` in `app-sheets.js` opens it and keeps the trail for the Back button. After "Try this breath", Back returns to the article (`learnReturn`). The Wim Hof article only shows to people who can see the technique (`techAllowed`).
- **One name everywhere:** a technique's title is always its everyday name (`<id>.name`): in the techniques list, on its page, in Learn, in links and chips. The professional name is only ever the small line under it (`Programs.officialName(id)`, which adds the yoga name for box, nostril and wake). Rows in Learn look like rows in the techniques list.
- `level` says how much research there is. The labels were tried and are off (`SHOW_LEVELS`).
- The page is there to encourage (the owner's wish): no general doubts, only cautions of real use (`note`, shown as "Good to know"). Still, write only what the source says and never claim an effect it didn't find. `tests/check.mjs` checks that every article is complete, every link and source exists, and every technique has an article.

## js/tour.js (`Tour`)
- `STEPS` lists what to light up on the main screen (a CSS selector, or `null` for a message in the middle of the screen). Each step's title and text are `tour.<key>.title` / `tour.<key>.text` in `i18n.js`.
- The dimming is one element (`.tour-spot`) with a huge shadow around it. It slides over each target, and the card goes below it, above it, or (for big areas) along the bottom of the screen.
- Started by the tour button at the top of the menu, or from the first-visit welcome. The app closes any open panel and pauses a running session first.
- It once had 25 steps and nobody needs 25 explanations at once, so it stays at six or fewer (`tests/check.mjs` checks). To replace a step, change its entry in `STEPS` and its two texts, in all three languages.

## Sharing, and js/survey.js (`Survey`)
- `shareText(text, url)` in `app-menu.js` opens the phone's share window (`navigator.share`). Where there is none it copies the text, and if that fails too, the text is shown on the page. The link is always `Reminders.PUBLIC_URL`, never the address bar's, which could hold a personal invitation.
- The picture and words that appear next to the link in a chat are the `og:` lines at the top of `index.html`. They can't follow the reader's language, so they are in Hebrew and English.
- `QUESTIONS` in `survey.js` lists the questions and their answers; the texts are in `i18n.js` under `survey.*`. `message()` turns the answers into plain text for `shareText()`. **The app itself sends nothing**, so the "Everything runs on your device" promise in About stays true. If the answers should one day reach the owner directly, `send`'s click in `render()` is the one place to change, together with that promise and the line under the questions (`survey.how`).
- `offerSurvey()` in `app.js` runs when "Done" is tapped. It shows the invitation once, from the 5th saved practice on (`AFTER`), and not after a practice before sleep (`session.bedtime`: 4-7-8, or the breath that continues it) or between 21:00 and 5:00. `sha.survey.v1` in `localStorage` remembers that it was offered or opened, so it never comes back.

## My practices, the first-visit welcome, "Notice your surroundings", and the quotes
- **My practices** (`app-breathing.js`, section "my practices"): a practice is `{ tech, params, minutes, cue, ambient: { id: level } }`, a snapshot of the method, its pace, the session length, the cue sound and the ambience mix (`snapshotPractice()`). `start()` stores the snapshot of every session as `settings.lastPractice`, which is what "Repeat last practice" replays. Up to `MAX_PRACTICES` (5) more are kept in `settings.practices`, saved by hand with "Save as my practice" (on a technique's page, on the Custom tab, and on the "Well done" card). Names are built from the set-up (`describePractice()`), so they follow the language. Broken or outdated entries are dropped on load (`validPractice()`). They are listed at the top of the Techniques tab (`renderPractices()`); one tap runs `startPractice()`, which restores everything and starts. **Wim Hof never skips its safety question:** its practices go through `openWimhof()`, and are greyed out while the check says "blocked".
- **First visit** (`showWelcome()`): a new person sees one instruction and a button. It runs a one-minute practice with `start({ minutes: 1 })`. `session.limit` holds that length for this session only, so the saved session length is untouched (`sessionMinutes()` reads it). "Take a short tour" and "Not now" are below the button.
- **Notice your surroundings** (`js/notice.js`): a full-screen overlay (`#notice`, not a card) with three stages. **Set-up** (`#notice-setup`): the sound between prompts (`bowl` | `chime` | `off`) and which background sounds play, both saved in `settings.notice` and passed in by `openNotice()` in `app.js`. The background sounds are a closed line saying what will play; tapping it opens the sounds to pick from. They are saved in `settings.notice.mix`, separately from the breathing's `settings.ambient` (only the volume is shared), and `noticeMix` in `app-sheets.js` holds them while they play. **Prompts** (`#notice-run`): four short prompts about what you can see, hear and feel. Each moves on by itself after 20 seconds (`STEP_MS`) or sooner with Next, and each new one plays `Sound.bell(style)` (one natural strike of the bowl or chime, whatever the breathing cue is) and a 60 ms vibration if vibration is on. The pause button freezes the timer and the progress bar and keeps the remaining time. Tapping outside does nothing; only ✕ (or Escape) closes it. Background sounds play through the same gate as a session: `syncAmbientGate()` also opens it while `noticeAmbience` is true. The screen is kept awake while it runs. **End** (`#notice-end`): `notice.finish`, a random quote, Done, and "Continue to breathing" (starts the current technique) or "Back to breathing" (resumes the paused session). There is no breathing in it and it is not worded as a treatment. It is opened from one quiet link that is always under the controls on the main screen (`#btn-notice`). While idle it reads "Notice your surroundings"; while a session is prepared, running or paused, `updateNoticeLink()` adds `.in-session` and it reads "Prefer not to focus on your breath?" instead (two spans, so both follow the language). It fades with calm mode and comes back on touch. It is no longer in the Breathing sheet, which holds only breathing. Opening it pauses a running session; closing it leaves the session paused, so nothing is lost. The prompts are `notice.steps` in `i18n.js`. If it was on screen for at least 50 seconds (`COUNTS_AFTER`, measured quietly, never shown, set-up not counted), closing it logs a session with `tech: 'notice'`, so it counts as practice in the journal like any other. A week with 4 or more sessions (`GOOD_WEEK` in `stats.js`) lights its unpractised days in a softer second colour (`.stats-day.rest`, the theme's `--hold`), only up to today, and never writes anything about them.
- **Wisdom quotes** (`js/quotes.js`): a list of `{ he, en, ru }`, each `[quote, short source]`. `Quotes.random(I18n.lang)` picks one with `Math.random()`, nothing remembered. `Notice.fillQuote(figure)` fills a `<figure class="quote">` (a `<blockquote>` and a `<figcaption>`); it is used on the "Well done" card (`#done-quote`, filled in `stopSession()`) and at the end of the surroundings exercise. Quotation marks come from CSS per language (“ ” English, « » Russian, plain " Hebrew, not italic in Hebrew).
- **Technique names**: `<id>.name` is the everyday name ("Let the stress go"), `<id>.line` says what you do in a few words and is shown under the name in the technique list, and `<id>.pro` is the professional one ("Cyclic sighing"), shown under the title on a technique's page (`#tech-pro`). `<id>.intro` is one sentence; background goes in `<id>.more`, inside "How to do it".
- **Technique colours**: `color` on each entry of `TECHNIQUES`; `techColor(id)` passes it to CSS as `--tech` for the little rhythm drawing and the `.tech-dot`. During a session the theme's own colours are used, because there blue means breathing and lilac means holding.
- **Before sleep** (`ALSO_BEDTIME` in `app-breathing.js`): the breaths besides 4-7-8 that suit bedtime. They get a moon in the list and links on 4-7-8's page. `BEDTIME_NEXT` in `app-session.js` is the one offered on the "Well done" card after 4-7-8; it runs for the usual session length.
- **Cautions**: any technique with a hold must have `<id>.caution` (`tests/check.mjs` checks). The Custom tab shows `caution.holds` when needed, and never goes faster than 15 breaths a minute (`FASTEST_CYCLE` and `slowEnough()` in `programs.js`; `tests/check.mjs` checks).
- **Safety for everyone**: one line on the welcome card (`welcome.safe`), "Is it safe?" as the second article in Learn, and a sentence in About that the app is not a medical device.

## js/notes.js (`Notes`): the notebook
- A full-screen overlay (`#notes`, sharing `.notice`'s look) with three stages: **home** (`#notes-home`: a question to think about, a blank page, a page to burn, my pages), **a page** (`#notes-page`) and **after the fire** (`#notes-gone`). `openNotes()` in `app.js` opens it and pauses a session.
- **The question** is an offer, never a form: a different one each day (`notes.questions` in `i18n.js`, the same number in each language), and it can be swapped, removed or ignored. A page keeps the question it answers in `q`.
- **Kept pages** are in `localStorage` (`sha.notes.v1`), as `{ id, title, body, q, cat, src, created, updated }`. They save themselves while you write (`touch()`, `flush()`). `title`, `cat` and `src` come from the earlier notebook and from the personal version's topics; they are always preserved. Nothing is sent anywhere. If that ever changes, the privacy line (`notes.private`) must change first.
- **A page to burn** (`{ burn: true }`) lives only in memory: `touch()` returns before anything is stored. Leaving it asks first, because the words will be gone.
- **The fire** (`fire()`): the page is cut along an uneven line that climbs (`clip-path`), and a canvas draws the glowing edge and the sparks. With "reduce motion" the page fades. A kept page is deleted from the phone before the first flame.
- **A copy:** save to a file, bring back from a file (pages that are already there are skipped), copy everything.

## js/audio.js (`Sound`)
- `Sound.ensure()` creates the audio system. Browsers only allow this after a tap or click, so it's called from button handlers. On iPhone it also asks to play even when the silent switch is on (Safari 17+).
- **Signal path**:
  - cues → `cueBus` (cue volume) → master, plus a reverb send
  - ambience → one gain per sound → `ambientBus` (on/off "gate") → master
  - master → gentle compressor → speakers
- **Cues**:
  - `bowl()`: five inharmonic overtones, each played as two slightly detuned tones so they shimmer
  - `chime()`: a warm fundamental with soft overtones
  - `mallet()`: a tiny noise "tap" that makes struck sounds feel real
  - the breath tone: a quiet chord through a low-pass filter. `shapeTone()` opens the filter and raises the volume over the length of each inhale, and does the reverse on the exhale.
  - The notes are in `BOWL_NOTES` and `CHIME_NOTES`.
  - `cue(kind)` picks the sound for each step kind. `powerIn` (Wim Hof's quick breaths) only plays a soft tick, and `retain` (the start of the Wim Hof hold) plays a deep bowl.
- **Reverb**: `makeImpulse()` generates a soft, dark room echo, so no reverb recording is needed.
- **Ambience**: `getBuffer()` loads and decodes a recording. `makeSeamless()` blends its last 3 seconds into its first 3, so it loops forever with no click or gap. `setAmbient(id, on, level)` fades a sound in or out. `setAmbientGate(open)` fades all ambience together, at session start, pause and end.
- `cue(phase, seconds)` is called at each phase change. `pause()`, `resume()` and `finish()` handle the tone voice and the closing bells.

## Common changes
- **Add a quick pattern:** add a line to `QUICK_PATTERNS` in `js/programs.js`.
- **Add a technique:**
  1. Add an entry to `TECHNIQUES` in `js/programs.js`, with its texts, `controls` and `summary`.
  2. Add a branch to `build()` that turns its settings into steps.
  3. Add its default settings to `DEFAULTS` in `js/app-settings.js`.
- **Add an ambient sound:**
  1. Put a looping `.mp3` file in `sounds/`.
  2. Add it to `AMBIENT_FILES` in `js/audio.js`.
  3. Add it to `AMBIENTS` in `js/app-settings.js`, with an icon (`<symbol id="i-…">` in `index.html`).
  4. Add it to the list in `service-worker.js`.

  To convert and loudness-match a recording:
  ```bash
  ffmpeg -i input.wav -t 90 -af "loudnorm=I=-24:TP=-3:LRA=11" -c:a libmp3lame -b:a 96k sounds/name.mp3
  ```
- **Change cue notes:** `BOWL_NOTES` / `CHIME_NOTES` in `js/audio.js`.
- **Change calm-mode delay:** `ZEN_DELAY` in `js/app-settings.js`.
- **After any change:** run `node tools/bump-version.mjs` (it raises `CACHE_VERSION` in `service-worker.js` by one), so phones that installed the app pick up the new version. Then run `node tests/check.mjs`. GitHub runs the same checks on every change and on pull requests also complains if the version wasn't bumped.

## Taking the breathing visuals out again
The sunset and bloom views (since removed), the nose/mouth hint, the breathing figure, the soft glow and the smaller touches that came with them (the "Well done" sunset, the rhythm lines, the Custom tab's moving dot, the welcome dot, the play/pause turn) all arrived together in one pull request, "Breathing visuals". Two ways back:
- **Remove just these, keep everything added later (recommended):** on GitHub open the project's **Pull requests** tab → **Closed** → "Breathing visuals" → the **Revert** button near the bottom → **Create pull request** → **Merge pull request**. GitHub makes a new change that takes out exactly what this pull request added. If later changes touched the same lines, GitHub says it can't revert automatically; then ask Claude to do it.
- **Go back to the app exactly as it was before them:** the branch `restore-point-before-breathing-visuals` is a frozen copy from just before. Anything added after it would be lost, so use this only as a last resort, or to look at or compare the old version.

Either way, run `node tools/bump-version.mjs` afterwards so installed phones pick up the change.
