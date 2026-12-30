# Sha · שָׁה · Ша

A calm, minimalist breathing guide.

A small dot travels along a line: **up while you breathe in, down while you breathe out, and sideways while you hold**. Your breathing timings draw the shape: Box breathing is a square, 4-7-8 is a triangle, and a pattern with no holds is a loop. If you prefer, a second view shows the same breath as a scrolling **wave**. Gentle sounds mark each step, and you can add real nature recordings in the background.

Everything runs in the web browser, on a computer or a phone. There's no account, nothing to download from an app store, and once the app has been opened it also works without internet.

- **How to open it on a computer or phone:** [docs/HOW-TO-RUN.md](docs/HOW-TO-RUN.md)
- **How the code works (for making changes):** [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md)
- **Breath journal and Learn:** the menu has a *Breath journal* card (a calm calendar of the days you practised, with no streaks or pressure) and a *Learn* card: 18 short articles in plain words, linked to each other and to the techniques, each saying what was tested, what was found, and which studies it rests on. Every technique’s page links to its article.
- **Future plans:** [docs/ROADMAP.md](docs/ROADMAP.md)

---

## About the name

**Sha** is "hush" in Hebrew, Yiddish and Russian. Short, quiet and a little mysterious, so it works in all three of the app's languages. Written without vowel marks, שה also reads as "lamb", a gentle, calm animal.

- **Backup name:** **Lev** (לב · Лев), meaning "heart" in Hebrew and "lion" in Russian.
- **Also considered:** Shalev (שָׁלֵו, "serene"; Sha + Lev joined together), Spira, Lama, Bambu.
- **Name checks (October 2026):**
  - Small apps in other categories use "Sha" (a friends-planning app, about 500 downloads) and "Lev" (a dog-meetup app, about 1,000 downloads).
  - Different fields, so they shouldn't block a breathing app. But before publishing commercially, search the trademark databases first:
    - TMview (tmdn.org/tmview)
    - USPTO (tmsearch.uspto.gov)
    - Israel Patent Office (trademarks.justice.gov.il)
  - Consider registering "Sha" for health and wellness apps.

## Logo

The icon is a sun setting into a calm violet sea, with its ring and a small lavender moon (design "E1 · Golden hour"). All the other logo options we explored are saved in `design/logo-options/`; see its README.

## Languages

**English, Hebrew (עברית) and Russian (Русский).** The app starts in the phone's own language when it's one of these, and otherwise in English. To switch, open ☰ Menu and tap the 🌐 language button in its top corner. A short list drops down, with each language written in its own script (no flags, since flags stand for countries rather than languages). In Hebrew the whole layout reads right-to-left. Everything is translated, including technique explanations, the tour, reminders and calendar events.

## What you see

The main screen is kept minimal:
- **At the top:** the ☰ **Menu** button on the left (on the right in Hebrew) with a 🌐 **language** button beside it, the app name in the middle, and a 🔊 **Sounds** button on the other side that opens just the sounds, in a small panel that grows out of the button. Below them: what to do now ("Breathe in", "Hold", "Breathe out"…) and the seconds left.
- **In the middle:** the shape and the moving dot. The side you're on now lights up. Breathing sides are blue, holding sides are lilac. Two small buttons under it switch between the two views: **shape** and **wave**. Behind them, a **soft light** swells as you breathe in and dims as you breathe out (it can be switched off in Options).
- **Nose or mouth:** under the countdown, a small face in profile with air flowing in or out, and the words "through your nose" or "through your mouth". It only appears where the technique's own instructions say so (for example, Let the stress go: in through the nose, out through the mouth). It can be switched off in Options.
- **At the bottom:**
  - the technique's name (tap it to choose another)
  - the **play / pause** button
  - the session length on the left
  - a **stop** button that appears once a session has started
  - the time left and how many breaths you've taken
- **Calm mode:** while you breathe, the buttons fade away after 4 seconds. Touch the screen to bring them back.
- **First visit:** a small welcome offers a one-minute practice with a single instruction. A short tour is one tap below it, and can be reopened from the menu.
- **My practices:** the first tab of the Breathing sheet (far left in English, far right in Hebrew), with Techniques in the middle and Custom on the other side. Under Breathing → Techniques, **Repeat last practice** and up to five saved practices (method, pace, length and sounds) start in one tap.
- **Notice your surroundings:** a short exercise with no breathing to follow, for moments when focusing on the breath doesn't feel right. It's an outlined button with an eye, always under the play button on the main screen (quieter, with no eye, during a session): it reads "Notice your surroundings", and during a session "Prefer not to focus on your breath?" (tapping it then pauses the session first). It fills the whole screen. First come two quick choices, remembered for next time: the sound between prompts (**Bowl**, **Soft bell** or **No sound**) and the **background sounds**, a closed line that says what will play and opens only if you want to change it (this choice is separate from the breathing's). Then four gentle prompts, one at a time; each new one rings the chosen sound and gives a short vibration, so you can look up from the phone. A pause button stops the clock, and tapping outside never closes it by accident (only the ✕ does). At the end: a wisdom quote, **Done**, and **Continue to breathing** (or **Back to breathing** if a session was paused).
- **Finished screen:** when time is up, the app waits for your last breath out, rings a soft closing bell, and shows your time, number of breaths, and a **wisdom quote** with its source. As the card opens, a small sun sets into the sea, the numbers count up, and the quote fades in.
- **Wisdom quotes:** 46 hand-picked quotes from Judaism, Buddhism, Hinduism and yoga, Taoism, Confucius, Islam, the Stoics and a few poets and thinkers, in Hebrew, English and Russian (`js/quotes.js`). One is picked completely at random at the end of every practice, breathing or "Notice your surroundings". The checked wording and full sources are in `docs/wisdom-quotes-picks-corrected.docx` and `docs/wisdom-quotes-he-en-ru.docx`. Five quotes by modern authors were later replaced by older ones that are free to use; see part 7 of docs/REVIEW.md.
- **Notebook** (the pencil at the top, or ☰ Menu → Notebook): a page to write on, with a question to think about for those who want one. Pages are kept only on the phone. A **page to burn** is never kept: when you’re done, it goes up in flames and is gone. Kept pages can be burned too, and the whole notebook can be saved to a file.

## Techniques

Tap the technique name at the bottom → **Techniques**. Each technique has an everyday name in large type, with its professional name small underneath, in the list and on its page:

| Everyday name (English · עברית · Русский) | Professional name |
|---|---|
| Let the stress go · לשחרר את הלחץ · Отпустить напряжение | Cyclic sighing |
| Find your focus · לחזור לפוקוס · Вернуть фокус | Box breathing |
| Find your balance · להתאזן · Обрести равновесие | Coherent breathing |
| Wind down for sleep · להירגע לפני השינה · Успокоиться перед сном | 4-7-8 breathing |
| Clear your head · לנקות את הראש · Прояснить голову | Alternate nostril breathing (nadi shodhana) |
| Wake up gently · להתעורר בעדינות · Мягко проснуться | Long breath in, short breath out (brahmana breathing) |
| Fill up with energy · להתמלא באנרגיה · Зарядиться энергией | The Wim Hof method (personal version only) |
| My own rhythm · הקצב שלי · Мой ритм (a pattern you set yourself) | Custom |

In the list, each technique shows what it does for you, what you do in a few words (including whether there are breath holds), and its own colour: sky blue for relief, amber for focus, green for balance, violet for sleep, moss for clearing the head, rose for waking up, ember for energy. The colour also marks the technique on the main screen, on its page and in My practices. Its page shows the professional name, one short sentence, and the rest under "How to do it". Techniques with breath holds carry a word of caution, and so does the Custom tab when a pattern has holds or is very fast.

The table below uses the professional names. **Cyclic sighing** is marked **Recommended**, and the app always opens with it. Other techniques are one tap away, and each keeps your own settings. Each one has a short explanation, a fold-out "How to do it", and a few controls. At the top of each page, **Show me how it looks** (closed until you tap it) opens a person in profile who breathes at that technique's pace: air flows in at the nose and out of the mouth where the technique says so, and the belly swells out of the body and sinks back. Change the pace and the figure follows straight away. In the list, a small line next to each technique shows its rhythm (Wim Hof's quick breaths and long hold, the flat tops of Box breathing…). On the **Custom** tab, a dot travels around your pattern's shape at your chosen pace. Press **Start** to begin.

| Technique | What it is | You can set |
|---|---|---|
| **Cyclic sighing** | Breathe in through the nose, stop for a moment, take a short extra sip of air to fill the lungs, then a long, slow breath out. In a 2023 Stanford study, 5 minutes a day lifted mood more than meditation. | Pace: Quick (1.5 + 0.7 · 4.4 s), Steady (2 + 1 · 6 s), Slow (3 + 1 · 8 s) or Deep (4 + 1 · 10 s). The breath out is always twice the breaths in, so it can't be set up wrong. The two breaths in are separated by a silent pause of about a second. |
| **Box breathing** | Breathe in, hold, breathe out, hold, all the same length. Used to stay calm and focused under pressure. | The length of each side |
| **Coherent breathing** | Slow, equal breaths in and out, about 5 to 6 a minute. No holds. | The length of each side |
| **4-7-8 breathing** | Breathe in, hold, then breathe out for even longer. A short exercise: it stops by itself after a few rounds, about a minute. The "Well done" card then offers to go on with coherent breathing, which has no holds. | Pace: Gentle, Steady (4-7-8 s) or Deep. Rounds: 2 to 6 (4 to start with) |
| **Alternate nostril breathing** | In through one nostril, out through the other, then switch. The screen says which nostril each time. No breath holds. | The length of each side |
| **Long breath in, short breath out** | A breath in twice as long as the breath out, at a steady rhythm. Yoga considers it energising. No holds, at most 10 breaths a minute, never completely full lungs. | Pace: Steady (4 · 2 s) or Slow (6 · 3 s) |
| **Wim Hof** (personal version only, see below) | Rounds of quick, deep breaths, then a hold on empty lungs (you tap anywhere on the breathing area, or the **Out of air? Tap to breathe in** button, the moment you need air), then a deep breath in and a 15-second recovery hold. While you wait, the shape view keeps gliding the dot with a soft ring, and the wave view rolls gentle swells and previews the breath in to come. Includes a safety note, and the first 3 times you open it, a short safety question (pregnancy, epilepsy, heart problems, high blood pressure, fainting). Answering that one applies greys Wim Hof out; a small "ask me again" link under it unlocks it later. Your hold times are shown at the end. | Breaths per round, number of rounds, pace |

**Before sleep** there is more than one breath to choose from. In the list, coherent breathing and cyclic sighing carry a small moon and "Also suits bedtime", the page of 4-7-8 links to both, and Learn has an article about it ("Which breath suits bedtime?").

## Two versions: public and personal

There are two versions of the app, made from the same files:

| | Address | What it has |
|---|---|---|
| **Public** | https://talbus96-pixel.github.io/sha/ | Everything except the Wim Hof method. This is the one to share and to offer in an app store. |
| **Personal** | https://talbus96-pixel.github.io/sha/my.html | The same app plus the Wim Hof method, for the owner and the people the owner approves by email. |

On the same phone and browser both share the settings, the journal and the notebook. The Wim Hof parts are all in the `my/` folder. `my.html` is made from `index.html` by itself, so the two never drift apart.

In the personal version there are no accounts and no server:

1. **The owner** opens a private owner's link once on each device. It must never be shared or put in this project.
2. **To approve someone:** ☰ Menu → **Personal invitation** (at the bottom) → type their email address → **Create an invitation** → **Send by email**.
3. **The person** opens the link and types that email address. The link works only together with that address. To keep it, they add that page to their home screen.

This decides what the app *shows*. The code of this project is public, so a programmer could still find the technique in it.

## Custom patterns

The **Custom** tab lets you set **Breathe in, Hold, Breathe out, Hold** yourself, in half-second steps (holds can be off). The fastest it goes is 15 breaths a minute. A small preview shows the shape your pattern makes. Quick picks: 4‑2‑4‑2 (like box breathing with shorter holds), Relax (4 · 6), Triangle (4 · 4 · 4). (Coherent breathing and the 4-7-8 "Wind Down" pattern are now full techniques of their own — see the table above.)

How the shape follows the timings:
- All four steps equal → **square**
- Equal holds, but different from the breaths → **rectangle**
- Only one hold → **triangle**
- No holds at all → **loop** (the breath in is the left side going up, the breath out the right side going down; the longer step gets more of the loop)

## Sounds

**Breathing cue**: the sound at each change of step:
- **Bowl**: a Tibetan singing bowl. A higher note means breathe in, a lower note means breathe out, and a soft small "ting" **between the two** means hold. The extra sip in cyclic sighing gets its own lighter note.
- **Chime**: a soft, warm chime with the same pattern. Every instrument follows it: the breath out is the lowest note, the hold is a soft note in between, and the breath in is higher.
- **Tone**: a continuous, gentle hum that swells and brightens as you breathe in and settles as you breathe out. It's good if you prefer to follow sound rather than look at the screen.
- **Off**: silence.

**Ring length** (for Bowl, Chime, Kalimba, Marimba and Harp): how long each sound lasts.
- **Natural**: each sound rings and fades by itself, as it always has.
- **Fits the breath**: each sound lasts exactly as long as the step and fades out as it ends, with the echo cut off too, so it never runs into the next one.

All cues are created live by the app, with a soft "room" echo added.

**Ambience**: real nature recordings. You can mix as many as you like, each with its own volume: Rain, Ocean, Stream, Forest (birds), Fire (crackling fireplace), Night (crickets), Wind, and Noise (soft brown noise). The recordings loop without a gap, and each one starts from a random point, so it doesn't sound the same every time. Ambience plays during your session, and while the Sounds section of the menu is open, so you can hear your mix.

Choose sounds in ☰ Menu → **Sounds** — or tap the 🔊 button at the top, which opens only the sounds, in a small panel connected to the button. A prominent **Mute all sounds** switch sits right at the top of it. Ambient sounds you switch on are added to your mix and play automatically during a breathing session, the same as always; they don't start playing on their own just because you picked them. If you want one playing right now, with or without a session, switch on **Keep playing in the background**, underneath the ambience tiles.

In Wim Hof's quick breathing, the cue on each breath in is only a soft tick, because a full bell every 2 seconds would be too much. Each breath out has a soft, warm note two octaves lower (A3 under the A5 tick) that swells in and fades over the breath out, without reverb, so it never sounds like a thud, which the **Out tone** button (bottom corner of the breathing area, Wim Hof only) switches on or off. A deep bowl marks the start of the breath hold.

## The menu

In the menu's top corner is the 🌐 **language** button. Below the title, a large button opens the **tour**: six short stops on the main screen (the dot, choosing an exercise, the length, start, the menu, and how the buttons come back while you breathe). Next / Back / Skip at any time.

Below it, a short list of sections. Tap a heading to open it; opening one closes the others. Each heading shows your current choice (for example "Look · Lagoon"), so you can see your settings without opening anything. The view (**shape or wave**) is chosen with two small buttons under the main screen, not in the menu.
- **Sounds**: breathing cue, cue volume, and the ambience mix (see above). Ambient sounds play as soon as you switch them on — no need to start a breathing session, and they keep playing after a session ends until you switch them off.
- **Session length**: 1, 3, 5, 10, 15, 20 or 30 minutes, or no limit. (4-7-8 and Wim Hof go by rounds instead.) Tapping the length button on the main screen opens this section directly, or, for those two, the technique's page, where the rounds are chosen.
- **Reminders**: see below.
- **Look**:
  - **Theme**: five light ones: **Day**, **Sunrise** (warm peach), **Meadow** (fresh green), **Lavender** and **Lagoon** (sea-glass aqua, the default for new installs). Three dark ones for evenings: **Night**, **Dusk** and **Forest**. A 🌙/☀️ button in the top bar switches between the last light and last dark theme you picked.
  - **Dot color**: match the theme, or pick from a curated set of colors, independent of the theme.
- **Options**: the 3-second get-ready countdown, vibration (Android only; iPhones don't let websites vibrate), with an extra switch **Pulse through the whole breath**: one pulse a second, longer and stronger as you breathe in, double and softer as you breathe out, still while you hold, keeping the screen on during a session, whether the time left stays visible during calm mode, the **nose or mouth** hint, and the **soft light** that breathes with you.
- **Share with friends**: opens the phone's own share window with a short, ready message and the app's address (on a computer, both are copied).
- **Tell us what you think**: a short questionnaire: a rating, what people liked, what got in their way and what they would add, all by tapping answers, and an optional line in their own words. The app itself sends nothing: the button turns the answers into a ready message, and the person chooses whom to send it to. It also offers itself **once**, after the 5th practice (not late in the evening or right after a bedtime one), and never again.
- **About**: what the app is, and the sound credits.

## Reminders

☰ Menu → **Reminders**. Pick one to four times of day and choose **Every day**, **Sun–Thu** (the Israeli work week) or **Mon–Fri**. Then add them to your calendar:
- **Google Calendar** (most Android phones): one button per time. Each opens Google Calendar with a repeating "Time to breathe" event already filled in. Just tap **Save**. Google may set its usual alert time (for example 10 minutes before). If you'd rather be reminded exactly on time, change the notification to "At time of event".
- **Apple, Samsung & other calendars** (iPhone and others): downloads one small calendar file with all your times. Open it and choose **Add All**. These reminders alert you right on time.

Each reminder contains a link back to the app.

Why the calendar? A website can't wake itself up while it's closed. Your phone's calendar can, reliably, on every phone. To stop the reminders, delete the "Time to breathe" event in your calendar (choose "all future events").

Set reminders up from the public website (or the installed app), not from the private Claude preview link, which blocks file downloads.

All your choices are remembered on your device.

## What was removed

The old version had a **"Music Sync"** screen. You picked a song file, the app tried to work out the song's tempo, and it paced the breathing to the beat. It was removed for three reasons:
- it often guessed the tempo wrong
- it only worked with music files saved on the device, not with Spotify or other streaming apps
- it cluttered an app that's meant to be simple

It can come back later if you miss it.

## Files

| File / folder | What it is |
|---|---|
| `index.html` | The page structure: the screen, the buttons, the panels. |
| `css/style.css` | The look: colours, themes, sizes, layout. |
| `js/programs.js` | The techniques (texts and settings), custom patterns, the timing of each step, and the shape each pattern makes. |
| `js/visual.js` | Draws the two views (shape, wave), the soft light behind them, and the small rhythm lines in the technique list. |
| `js/figure.js` | The person breathing on each technique's page (the belly, and air at the nose or mouth). |
| `js/i18n.js` | All the app's text in English, Hebrew and Russian. |
| `js/survey.js` | The short questionnaire (its texts are in `i18n.js` under `survey.*`). |
| `js/tour.js` | The short tour of the main screen (its texts are in `i18n.js` under `tour.*`). |
| `js/notice.js` | The "Notice your surroundings" exercise (its prompts are in `i18n.js` under `notice.*`). |
| `js/notes.js` | The notebook: its pages, the page to burn and the fire (its texts and questions are in `i18n.js` under `notes.*`). |
| `js/quotes.js` | The 46 wisdom quotes in three languages, shown at the end of every practice. |
| `js/dialogs.js` | Moves keyboard and screen-reader focus into a pop-up window when it opens, keeps Tab inside it, and returns focus to the opening button when it closes. |
| `js/reminders.js` | Builds the calendar reminders (Google Calendar links and the .ics calendar file). |
| `js/app-settings.js`, `app-session.js`, `app-sheets.js`, `app-breathing.js`, `app-menu.js`, `app.js` | The app itself, in six files by topic (settings; the breathing session; panels; the Breathing panel; the menu; start-up). They load in that order and share their names; see docs/HOW-IT-WORKS.md. |
| `my.html`, `my/`, `manifest-my.webmanifest` | The personal version: what it adds to the public one (the Wim Hof method and personal invitations). `my.html` is made by `tools/make-personal.mjs`; don't edit it by hand. |
| `js/audio.js` | All the sound: the bowl, chime, plucked and tone cues, their ring length, and playing the nature recordings. |
| `sounds/` | The nature recordings. |
| `design/` | The saved logo options and an icon preview. |
| `manifest-sha.webmanifest`, `service-worker.js`, `icons/` | Let phones install the app on the home screen and use it without internet. |

## Sound credits

The ambient recordings come from the open-source [Blanket](https://github.com/rafaelmardojai/blanket) project. They were re-encoded and their volumes evened out for this app.

| Sound | Recorded by | License |
|---|---|---|
| [Rain](https://freesound.org/people/alex36917/sounds/524605/) | alex36917 | CC BY |
| [Ocean](https://freesound.org/people/Luftrum/sounds/48412/) | Luftrum | CC BY |
| [Stream](https://freesound.org/people/gluckose/sounds/333987/) | gluckose | CC0 |
| [Forest](https://freesound.org/people/kvgarlic/sounds/156826/) | kvgarlic | CC0 |
| [Fireplace](https://soundbible.com/1543-Fireplace.html) | ezwa | Public domain |
| [Night](https://soundbible.com/2083-Crickets-Chirping-At-Night.html) | Lisa Redfern | Public domain |
| [Wind](https://freesound.org/people/felix.blume/sounds/217506/) | felix.blume | CC0 |

"CC BY" means the sound is free to use as long as the recordist is credited. The app does this in ☰ Menu → About.

## Ideas for later

- A history screen showing your sessions per day (and Wim Hof hold records).
- Voice guidance ("breathe in… breathe out").
- More ambient recordings.
